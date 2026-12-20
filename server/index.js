import express from 'express';
import https from 'https';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import dotenv from 'dotenv';
dotenv.config();
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { db as firestore, auth as firebaseAuth } from './firebaseAdmin.js';
import {
  queryCollection,
  getDocById,
  setDocById,
  updateDocById,
  deleteDocById,
  getUserByEmail,
  linkStudentByEmail,
  saveBulkAttendance,
  approveJoinRequestTransaction,
} from './firestoreService.js';
import {
  saveStudentSubmissionFile,
  saveStudyMaterialFile,
  saveExamPaperFile,
  saveDoubtAttachmentFile,
} from './googleDriveService.js';
import {
  getServerExamWindowState,
  computeServerRemainingSeconds,
  validateExamAnswers,
  mergeActivityEvents,
  sanitizeLockReason,
  sanitizeOfflineDisconnect,
  buildPinAttemptDocId,
  checkFirestorePinRateLimit,
  recordFirestoreWrongPin,
  clearFirestorePinAttempts,
  stripLegacySelfieFields,
} from './examSecurity.js';

import { securityHeadersMiddleware } from './security/securityHeaders.js';
import { getClientIp } from './security/clientIp.js';
import { logSecurityEvent } from './security/auditLogger.js';
import {
  checkLoginLockout,
  recordLoginFailure,
  recordLoginSuccess,
  loginLimiterMiddleware,
  registrationLimiterMiddleware,
  authLimiterMiddleware,
} from './security/rateLimiter.js';
import { botDefenseMiddleware } from './security/botDefense.js';
import { signAuthToken, verifyAuthToken, ALLOWED_ROLES } from './security/jwtService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Trust reverse proxy (e.g. Vercel, Nginx, Cloudflare) for accurate client IP resolution
app.set('trust proxy', process.env.TRUST_PROXY ? (isNaN(Number(process.env.TRUST_PROXY)) ? process.env.TRUST_PROXY : Number(process.env.TRUST_PROXY)) : 1);

// Attach OWASP security headers to all responses
app.use(securityHeadersMiddleware);

// Strict JWT_SECRET checking
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET environment variable is not set. Please create a .env file with a secure JWT_SECRET.');
  process.exit(1);
}

// CORS configuration: Allow configured domains and local development environments strictly
const configuredOrigins = (process.env.ALLOWED_ORIGIN || process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const defaultAllowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3002',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:3002',
  'http://127.0.0.1:5173',
  ...configuredOrigins,
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      if (process.env.NODE_ENV === 'production') {
        return callback(new Error('CORS Error: Origin header is required in production'));
      }
      return callback(null, true);
    }
    if (defaultAllowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS Error: Origin ${origin} not allowed by Access-Control policy`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Global Request Parser (1MB default limit)
const UPLOAD_ROUTES = new Set([
  '/api/homework/upload-submission',
  '/api/documents/upload-material',
  '/api/exams/upload-paper',
  '/api/doubts/upload-attachment',
]);
const defaultJsonParser = express.json({ limit: '1mb' });
// Skip global 1mb parser on upload routes so authenticateToken runs BEFORE body buffering
// and legitimate uploads up to 7 MB binary (~10.5mb JSON) are handled by uploadJsonParser.
app.use((req, res, next) => {
  if (UPLOAD_ROUTES.has(req.path)) return next();
  return defaultJsonParser(req, res, next);
});
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// Parser with 25MB limit for large file uploads
// 7 MB binary -> ~9.33 MB base64 + data-URL prefix & JSON metadata fits comfortably inside 10.5mb
const MAX_UPLOAD_BINARY_BYTES = 7 * 1024 * 1024;
const MAX_UPLOAD_BASE64_LENGTH = Math.ceil((MAX_UPLOAD_BINARY_BYTES * 4) / 3) + 256;
const uploadJsonParser = express.json({ limit: '10.5mb' });

// Hardened Rate Limiting & Abuse Defenses
const loginLimiter = loginLimiterMiddleware;
const authLimiter = authLimiterMiddleware(50, 15 * 60 * 1000);

// Pre-computed dummy bcrypt hash for timing attack & account enumeration prevention
const DUMMY_BCRYPT_HASH = '$2a$10$e8lB0Fj8e1K8m7Ua2G2uE.RkXUu7Y.p4S6M/XW0y31f3NqXhV9ege';

const isAdmin = (req) => req.user?.role === 'ADMIN';
const isTeacher = (req) => req.user?.role === 'TEACHER' || req.user?.role === 'ADMIN';
const isStudent = (req) => req.user?.role === 'STUDENT';
const isParent = (req) => req.user?.role === 'PARENT';
const MIN_PASSWORD_LENGTH = 8;

export const validateStrongPassword = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
    };
  }
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  if (!hasLetter || !hasNumber) {
    return {
      valid: false,
      error: 'Password must contain at least one letter and one number',
    };
  }
  return { valid: true };
};

// --- Authentication Middleware ---
export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  // Strictly reject URL query parameter tokens to eliminate token exposure via logs, history, and referrer leaks
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // 1. Try local HMAC JWT with strict signature, expiry, issuer, audience, and role verification
  try {
    const localDecoded = verifyAuthToken(token, JWT_SECRET);
    req.user = localDecoded;
    return next();
  } catch (jwtErr) {
    // Not a local HMAC JWT, verify as Firebase ID Token
  }

  // 2. Firebase ID token verification using Firebase Admin SDK
  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token);
    const uid = decodedToken.uid || decodedToken.sub;
    const email = (decodedToken.email || '').toLowerCase().trim();

    // Check custom claims or Firestore users record
    const isTeacherClaim = decodedToken.role === 'teacher' || decodedToken.role === 'TEACHER';
    let dbUser = await getDocById('users', uid);

    if (!dbUser && email) {
      dbUser = await getUserByEmail(email);
    }

    let resolvedRole = 'STUDENT';
    if (isTeacherClaim || dbUser?.role === 'TEACHER') {
      resolvedRole = 'TEACHER';
    } else if (dbUser?.role === 'ADMIN') {
      resolvedRole = 'ADMIN';
    }

    // Auto-sync into Firestore users collection if absent
    if (!dbUser && email) {
      dbUser = {
        id: uid,
        name: decodedToken.name || email.split('@')[0],
        email: email,
        password_hash: 'FIREBASE_AUTH',
        role: resolvedRole,
        student_id: null,
        status: 'active',
        created_at: new Date().toISOString()
      };
      await setDocById('users', uid, dbUser);
    }

    req.user = {
      id: uid,
      email: email,
      name: decodedToken.name || dbUser?.name || 'User',
      role: resolvedRole,
      student_id: dbUser?.student_id || null,
    };

    if (resolvedRole === 'STUDENT' && !req.user.student_id) {
      req.user.student_id = await linkStudentByEmail(req.user);
    }

    return next();
  } catch (fbErr) {
    return res.status(403).json({ error: 'Token expired or invalid: signature verification failed' });
  }
};

export const optionalToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const localDecoded = verifyAuthToken(token, JWT_SECRET);
    req.user = localDecoded;
    return next();
  } catch (e) {}

  try {
    const decodedToken = await firebaseAuth.verifyIdToken(token);
    if (decodedToken) {
      const uid = decodedToken.uid;
      const dbUser = await getDocById('users', uid);
      req.user = {
        id: uid,
        email: decodedToken.email || '',
        name: decodedToken.name || 'User',
        role: dbUser?.role || 'STUDENT',
        student_id: dbUser?.student_id || null,
      };
    }
  } catch (e) {}

  next();
};

export const authorizeRole = (...requiredRoles) => {
  return (req, res, next) => {
    if (!req.user || !requiredRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied: Insufficient privileges' });
    }
    next();
  };
};

// Global route guard: require auth for all /api except public paths
const PUBLIC_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/parent-login',
  '/auth/verify-access-code',
  '/health'
]);

// Serve uploaded files statically with authentication verification (Bug 11 fix)
app.use('/uploads', authenticateToken, express.static(path.join(__dirname, 'uploads')));

app.use('/api', (req, res, next) => {
  if (PUBLIC_PATHS.has(req.path)) return next();
  return authenticateToken(req, res, next);
});

// ==========================================
// 1. AUTHENTICATION & ADMIN PROVISIONING
// ==========================================

// POST /api/auth/register (Forces STUDENT role on public registration; strips password_hash)
app.post('/api/auth/register', registrationLimiterMiddleware, botDefenseMiddleware, async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    const cleanName = String(name).trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({ error: 'Full name must be between 2 and 80 characters' });
    }
    const pwdValidation = validateStrongPassword(password);
    if (!pwdValidation.valid) {
      return res.status(400).json({ error: pwdValidation.error });
    }

    const assignedRole = 'STUDENT';
    const normalizedEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      logSecurityEvent({
        type: 'REGISTRATION_DUPLICATE_ATTEMPT',
        ip: getClientIp(req),
        target: normalizedEmail,
        status: 'WARN',
      });
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUserId = `user_${randomUUID()}`;
    const newUser = {
      id: newUserId,
      name: cleanName,
      email: normalizedEmail,
      password_hash: passwordHash,
      role: assignedRole,
      student_id: null,
      status: 'active',
      created_at: new Date().toISOString()
    };

    await setDocById('users', newUserId, newUser);
    newUser.student_id = await linkStudentByEmail(newUser);

    // Security fix (Bug 2): Explicitly strip password_hash before JWT signing and HTTP response
    const safeUser = {
      id: newUserId,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      student_id: newUser.student_id || null,
      status: newUser.status,
      created_at: newUser.created_at,
    };

    const token = signAuthToken(safeUser, JWT_SECRET, { expiresIn: '7d' });
    logSecurityEvent({
      type: 'REGISTRATION_SUCCESS',
      ip: getClientIp(req),
      target: normalizedEmail,
      status: 'INFO',
      details: { role: assignedRole },
    });
    return res.status(201).json({ token, user: safeUser });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Server error processing registration' });
  }
});

// POST /api/auth/parent-login
app.post('/api/auth/parent-login', loginLimiterMiddleware, botDefenseMiddleware, async (req, res) => {
  try {
    const { studentIdentifier, parentPinOrPhone } = req.body || {};
    if (!studentIdentifier || !parentPinOrPhone) {
      return res.status(400).json({ error: 'Student identifier and Parent PIN/Phone are required' });
    }

    const cleanId = String(studentIdentifier).trim();
    const cleanPin = String(parentPinOrPhone).trim();

    // Check account-level & IP-level lockout
    const lockout = checkLoginLockout(req, cleanId);
    if (lockout.locked) {
      res.setHeader('Retry-After', lockout.retryAfterSeconds);
      return res.status(429).json({ error: lockout.message, retryAfter: lockout.retryAfterSeconds });
    }

    let student = await getDocById('students', cleanId);
    if (!student) {
      // Query by roll_number (snake_case)
      const rollMatch = await firestore.collection('students')
        .where('roll_number', '==', cleanId)
        .limit(1)
        .get();
      if (!rollMatch.empty) {
        student = { id: rollMatch.docs[0].id, ...rollMatch.docs[0].data() };
      }
    }

    if (!student) {
      // Query by rollNumber (camelCase)
      const rollMatchCamel = await firestore.collection('students')
        .where('rollNumber', '==', cleanId)
        .limit(1)
        .get();
      if (!rollMatchCamel.empty) {
        student = { id: rollMatchCamel.docs[0].id, ...rollMatchCamel.docs[0].data() };
      }
    }

    if (!student) {
      // Query by exact name
      const nameMatch = await firestore.collection('students')
        .where('name', '==', cleanId)
        .limit(1)
        .get();
      if (!nameMatch.empty) {
        student = { id: nameMatch.docs[0].id, ...nameMatch.docs[0].data() };
      }
    }

    if (!student) {
      // Case-insensitive name or roll number lookup fallback
      const lowerCleanId = cleanId.toLowerCase();
      const snap = await firestore.collection('students').limit(150).get();
      const match = snap.docs.find(d => {
        const data = d.data();
        const n = (data.name || '').toLowerCase().trim();
        const r1 = (data.roll_number || '').toLowerCase().trim();
        const r2 = (data.rollNumber || '').toLowerCase().trim();
        return n === lowerCleanId || r1 === lowerCleanId || r2 === lowerCleanId;
      });
      if (match) {
        student = { id: match.id, ...match.data() };
      }
    }

    if (!student) {
      await recordLoginFailure(req, cleanId);
      return res.status(401).json({ error: 'Authentication failed. Please verify student details and guardian PIN.' });
    }

    const exactParentPhone = (student.parent_phone || '').trim();
    const exactStudentPhone = (student.phone || '').trim();
    const explicitParentPin = (student.parent_pin || '').trim();

    // Security fix (Bug 4): If no phone or PIN is registered, strictly reject. Default 1234/2026 PINs are eliminated!
    if (!exactParentPhone && !exactStudentPhone && !explicitParentPin) {
      await recordLoginFailure(req, cleanId);
      return res.status(401).json({
        error: 'No guardian phone or PIN registered for this student. Please contact administration to register guardian details.'
      });
    }

    // Ban default/trivial PINs when explicit PIN is not set to prevent brute-force bypass
    const bannedPins = new Set(['0000', '1234', '2026', '1111']);
    if (bannedPins.has(cleanPin) && cleanPin !== explicitParentPin) {
      await recordLoginFailure(req, cleanId);
      return res.status(401).json({
        error: 'Authentication failed. Default or trivial PINs are not permitted.'
      });
    }

    const cleanPinDigits = cleanPin.replace(/\D/g, '');
    const parentPhoneDigits = exactParentPhone.replace(/\D/g, '');
    const studentPhoneDigits = exactStudentPhone.replace(/\D/g, '');

    let isAuthorized = false;

    // 1. Explicit parent PIN check
    if (explicitParentPin && cleanPin === explicitParentPin) {
      isAuthorized = true;
    }

    // 2. Full phone number matching (>= 10 digits)
    if (!isAuthorized && cleanPinDigits.length >= 10) {
      if ((parentPhoneDigits && parentPhoneDigits.endsWith(cleanPinDigits)) ||
          (studentPhoneDigits && studentPhoneDigits.endsWith(cleanPinDigits))) {
        isAuthorized = true;
      }
    }

    // 3. Match last 4 digits only when a valid registered mobile number (>= 10 digits) exists
    if (!isAuthorized && cleanPinDigits.length >= 4) {
      const matchParent = parentPhoneDigits.length >= 10 && parentPhoneDigits.endsWith(cleanPinDigits);
      const matchStudent = studentPhoneDigits.length >= 10 && studentPhoneDigits.endsWith(cleanPinDigits);
      if (matchParent || matchStudent) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      await recordLoginFailure(req, cleanId);
      return res.status(401).json({ error: 'Authentication failed. Please verify student details and guardian PIN.' });
    }

    // Successful authentication: reset failed attempt tracking
    recordLoginSuccess(req, cleanId);

    const parentUser = {
      id: `parent_${student.id}`,
      name: `Parent of ${student.name}`,
      email: student.email ? `parent.${student.email}` : `parent_${student.id}@mec.edu`,
      role: 'PARENT',
      student_id: student.id,
      student_name: student.name,
      status: 'active'
    };

    const token = signAuthToken(parentUser, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: parentUser });
  } catch (err) {
    console.error('Parent login error:', err);
    return res.status(500).json({ error: 'Internal server error during parent verification' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', loginLimiterMiddleware, botDefenseMiddleware, async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  // Check account-level & IP-level lockout
  const lockout = checkLoginLockout(req, normalizedEmail);
  if (lockout.locked) {
    res.setHeader('Retry-After', lockout.retryAfterSeconds);
    return res.status(429).json({ error: lockout.message, retryAfter: lockout.retryAfterSeconds });
  }

  try {
    const user = await getUserByEmail(normalizedEmail);
    if (!user) {
      // Timing attack defense: execute identical bcrypt work to prevent account enumeration
      await bcrypt.compare(String(password), DUMMY_BCRYPT_HASH);
      await recordLoginFailure(req, normalizedEmail);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Security fix (Bug 3): Demo accounts strictly restricted to non-production environments
    const isNonProduction = process.env.NODE_ENV !== 'production';
    const isDemoStudent = isNonProduction && normalizedEmail === 'demostudent@gmail.com';
    const isDemoTeacher = isNonProduction && (normalizedEmail === 'demoteacher@gmail.com' || normalizedEmail === 'teacher@test.com');

    let valid = false;
    if (isDemoStudent && (password === 'demostudent' || password === 'DemoStudent123!' || password === 'Student@MEC2026!')) {
      valid = true;
    } else if (isDemoTeacher && (password === 'demoteacher' || password === 'DemoTeacher123!' || password === 'Teacher@MEC2026!')) {
      valid = true;
    } else if (user.password_hash && user.password_hash !== 'FIREBASE_AUTH') {
      valid = await bcrypt.compare(password, user.password_hash);
    } else {
      // Firebase auth user trying local credentials: dummy compare to prevent timing leak
      await bcrypt.compare(String(password), DUMMY_BCRYPT_HASH);
    }

    if (!valid) {
      await recordLoginFailure(req, normalizedEmail);
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Login successful: reset failed attempt tracking
    recordLoginSuccess(req, normalizedEmail);

    if (user.role === 'STUDENT' && !user.student_id) {
      user.student_id = await linkStudentByEmail(user);
    }

    const authUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      student_id: user.student_id || null,
      status: user.status || 'active'
    };

    const token = signAuthToken(authUser, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: authUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Authentication verification error' });
  }
});

// GET /api/auth/me
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await getDocById('users', req.user.id);
    if (!user) {
      return res.json({ user: req.user });
    }
    return res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        student_id: user.student_id,
        status: user.status,
        created_at: user.created_at
      }
    });
  } catch (err) {
    return res.json({ user: req.user });
  }
});

// POST /api/auth/firebase-session (Bridge Firebase ID Token to local HMAC JWT & auto-sync Firestore)
app.post('/api/auth/firebase-session', authLimiter, authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    if (!user || !user.id) {
      return res.status(401).json({ error: 'Failed to authenticate user session' });
    }

    const dbUser = await getDocById('users', user.id);
    const payload = {
      id: dbUser?.id || user.id,
      name: dbUser?.name || user.name,
      email: dbUser?.email || user.email,
      role: dbUser?.role || user.role || 'STUDENT',
      student_id: dbUser?.student_id || user.student_id || null,
      status: dbUser?.status || 'active',
    };

    const token = signAuthToken(payload, JWT_SECRET, { expiresIn: '7d' });
    return res.json({
      success: true,
      token,
      user: payload,
    });
  } catch (err) {
    console.error('Firebase session bridge error:', err);
    return res.status(500).json({ error: 'Failed to establish local session' });
  }
});

// PUT /api/auth/profile (Update authenticated user profile safely without client-side role escalation)
app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const existing = await getDocById('users', userId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const {
      name,
      phone,
      parentPhone,
      className,
      batchId,
      batchName,
      schoolName,
      institution,
      department,
      qualifications
    } = req.body || {};

    const updates = {
      updatedAt: new Date().toISOString()
    };

    if (name !== undefined) updates.name = String(name).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();
    if (parentPhone !== undefined) updates.parentPhone = String(parentPhone).trim();
    if (className !== undefined) updates.className = String(className).trim();
    if (batchId !== undefined) updates.batchId = batchId;
    if (batchName !== undefined) updates.batchName = batchName;
    if (schoolName !== undefined) updates.schoolName = String(schoolName).trim();
    if (institution !== undefined) updates.institution = String(institution).trim();
    if (department !== undefined) updates.department = String(department).trim();
    if (qualifications !== undefined) updates.qualifications = String(qualifications).trim();

    // Security rule: Clients can NEVER escalate role or approval status via profile update
    // Role and status remain server-controlled

    await updateDocById('users', userId, updates);
    const updatedUser = await getDocById('users', userId);
    if (updatedUser) {
      delete updatedUser.password_hash;
    }
    return res.json({ success: true, user: updatedUser });
  } catch (err) {
    console.error('Error updating user profile:', err);
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/verify-access-code (For teacher registration validation - public endpoint)
app.post('/api/auth/verify-access-code', (req, res) => {
  const { code } = req.body || {};
  const validCode = process.env.TEACHER_ACCESS_CODE || process.env.TEACHER_INVITE_CODE;
  if (!validCode) {
    return res.status(500).json({ error: 'Teacher registration not configured on server' });
  }
  if (!code || String(code).trim().toUpperCase() !== String(validCode).trim().toUpperCase()) {
    return res.status(403).json({ error: 'Invalid teacher access code' });
  }
  return res.json({ success: true, message: 'Valid teacher invite code' });
});

// POST /api/auth/claim-teacher (Authenticated endpoint to securely upgrade user role to TEACHER on server)
app.post('/api/auth/claim-teacher', authenticateToken, async (req, res) => {
  try {
    const { code, name, phone, institution, department, qualifications, designation } = req.body || {};
    const validCode = process.env.TEACHER_ACCESS_CODE || process.env.TEACHER_INVITE_CODE;
    if (!validCode) {
      return res.status(500).json({ error: 'Teacher registration not configured on server' });
    }

    const isAlreadyTeacher = req.user?.role === 'TEACHER' || req.user?.role === 'ADMIN';
    if (!isAlreadyTeacher) {
      if (!code || String(code).trim().toUpperCase() !== String(validCode).trim().toUpperCase()) {
        return res.status(403).json({ error: 'Invalid teacher access code' });
      }
    }

    const userId = req.user.id;
    const existing = await getDocById('users', userId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updates = {
      role: 'TEACHER',
      status: 'active',
      updatedAt: new Date().toISOString()
    };

    if (name) updates.name = String(name).trim();
    if (phone) updates.phone = String(phone).trim();
    if (institution) updates.institution = String(institution).trim();
    if (department) updates.department = String(department).trim();
    if (qualifications) updates.qualifications = String(qualifications).trim();
    if (designation) updates.designation = String(designation).trim();

    await updateDocById('users', userId, updates);

    // If Firebase Auth user, set custom claims via Admin SDK
    if (firebaseAuth && userId) {
      try {
        await firebaseAuth.setCustomUserClaims(userId, { role: 'teacher' });
      } catch (fbErr) {
        console.warn('Firebase setCustomUserClaims warning:', fbErr.message);
      }
    }

    const updatedUser = await getDocById('users', userId);
    if (updatedUser) {
      delete updatedUser.password_hash;
    }

    const token = signAuthToken(updatedUser, JWT_SECRET, { expiresIn: '7d' });
    return res.json({
      success: true,
      message: 'Educator role and profile verified successfully on server',
      token,
      user: updatedUser
    });
  } catch (err) {
    console.error('Claim teacher error:', err);
    return res.status(500).json({ error: 'Failed to assign teacher role' });
  }
});

// POST /api/admin/teachers (Admin securely provisions teacher)
app.post('/api/admin/teachers', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Teacher name, email, and password are required' });
    }
    const pwdValidation = validateStrongPassword(password);
    if (!pwdValidation.valid) {
      return res.status(400).json({ error: pwdValidation.error });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const teacherId = `user_${randomUUID()}`;
    const teacherData = {
      id: teacherId,
      name: String(name).trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role: 'TEACHER',
      status: 'active',
      created_at: new Date().toISOString()
    };

    await setDocById('users', teacherId, teacherData);

    return res.status(201).json({
      success: true,
      teacher: { id: teacherId, name: teacherData.name, email: teacherData.email, role: 'TEACHER', status: 'active' }
    });
  } catch (err) {
    console.error('Admin create teacher error:', err);
    return res.status(500).json({ error: 'Server error provisioning teacher account' });
  }
});

// GET /api/admin/teachers
app.get('/api/admin/teachers', authenticateToken, authorizeRole('ADMIN'), async (req, res) => {
  try {
    const teachers = await queryCollection('users', [['role', '==', 'TEACHER']]);
    return res.json(teachers.map(t => ({ id: t.id, name: t.name, email: t.email, role: t.role, status: t.status })));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. BATCHES & CLASSES
// ==========================================

// GET /api/batches
app.get('/api/batches', async (req, res) => {
  try {
    let batches = await queryCollection('batches');
    if (req.user && isTeacher(req) && !isAdmin(req)) {
      batches = batches.filter(b => !b.teacher_id || b.teacher_id === req.user.id);
    }
    return res.json(batches);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/batches
app.post('/api/batches', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { name, grade, timing, days, fee_amount, max_students, class_id, invite_code } = req.body;
  if (!name) return res.status(400).json({ error: 'Batch name is required' });

  const id = `batch_${randomUUID()}`;
  const batchData = {
    id,
    name,
    grade: grade || '',
    timing: timing || '',
    days: days || '',
    fee_amount: Number(fee_amount) || 0,
    max_students: Number(max_students) || 30,
    class_id: class_id || null,
    invite_code: invite_code || '',
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('batches', id, batchData);
    return res.status(201).json(batchData);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/batches/:id
app.put('/api/batches/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('batches', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Batch not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to update this batch' });
    }

    const { name, grade, timing, days, fee_amount, max_students, class_id, invite_code } = req.body;
    const updates = {
      ...(name && { name }),
      ...(grade !== undefined && { grade }),
      ...(timing !== undefined && { timing }),
      ...(days !== undefined && { days }),
      ...(fee_amount !== undefined && { fee_amount: Number(fee_amount) }),
      ...(max_students !== undefined && { max_students: Number(max_students) }),
      ...(class_id !== undefined && { class_id }),
      ...(invite_code !== undefined && { invite_code }),
    };

    await updateDocById('batches', req.params.id, updates);
    const updated = await getDocById('batches', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/batches/:id
app.delete('/api/batches/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('batches', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Batch not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this batch' });
    }

    await deleteDocById('batches', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/classes
app.get('/api/classes', async (req, res) => {
  try {
    let classes = await queryCollection('classes');
    if (req.user && isTeacher(req) && !isAdmin(req)) {
      classes = classes.filter(c => !c.teacher_id || c.teacher_id === req.user.id);
    }
    return res.json(classes);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/classes
app.post('/api/classes', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { name, academic_class, subject, description, room, max_students, color_theme } = req.body;
  if (!name) return res.status(400).json({ error: 'Class name is required' });

  const id = `class_${randomUUID()}`;
  const data = {
    id,
    name,
    academic_class: academic_class || '',
    subject: subject || '',
    description: description || '',
    room: room || '',
    max_students: Number(max_students) || 30,
    status: 'active',
    color_theme: color_theme || 'emerald',
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('classes', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/classes/:id
app.put('/api/classes/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('classes', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Class not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to update this class' });
    }

    await updateDocById('classes', req.params.id, req.body);
    const updated = await getDocById('classes', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/classes/:id
app.delete('/api/classes/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('classes', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Class not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this class' });
    }

    await deleteDocById('classes', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------
// 2.3 SCHEDULES
// ------------------------------------------

// GET /api/schedules
app.get('/api/schedules', async (req, res) => {
  try {
    let schedules = await queryCollection('schedules');
    if (isTeacher(req) && !isAdmin(req)) {
      schedules = schedules.filter(s => !s.teacherId && !s.teacher_id || (s.teacherId === req.user.id || s.teacher_id === req.user.id));
    }
    return res.json(schedules);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/schedules
app.post('/api/schedules', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const id = req.body.id || `sch_${randomUUID()}`;
    const scheduleData = {
      ...req.body,
      id,
      teacherId: req.user.id,
      teacher_id: req.user.id,
      createdAt: req.body.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    await setDocById('schedules', id, scheduleData);
    return res.status(201).json(scheduleData);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/schedules/:id
app.put('/api/schedules/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('schedules', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Schedule not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id && existing.teacherId && existing.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to modify this schedule' });
    }

    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    await updateDocById('schedules', req.params.id, updates);
    const updated = await getDocById('schedules', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/schedules/:id
app.delete('/api/schedules/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('schedules', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Schedule not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id && existing.teacherId && existing.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this schedule' });
    }

    await deleteDocById('schedules', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. STUDENTS DIRECTORY
// ==========================================

// GET /api/students — Server-side filtered & bounded query (zero full-collection scan)
app.get('/api/students', async (req, res) => {
  try {
    const queryLimit = Math.min(Math.max(1, Number(req.query.limit) || 200), 500);
    const startAfterDocId = req.query.startAfter ? String(req.query.startAfter) : undefined;

    // Strict Data Isolation: direct single-document read for students/parents
    if (isStudent(req)) {
      const studentId = req.user.student_id;
      if (!studentId) return res.json([]);
      const myDoc = await getDocById('students', studentId);
      if (myDoc) return res.json([myDoc]);
      if (req.user.email) {
        const byEmail = await queryCollection('students', [['email', '==', req.user.email]], null, 'desc', { limit: 1 });
        return res.json(byEmail);
      }
      return res.json([]);
    }

    if (isParent(req)) {
      const studentId = req.user.student_id;
      if (!studentId) return res.json([]);
      const childDoc = await getDocById('students', studentId);
      return res.json(childDoc ? [childDoc] : []);
    }

    const filters = [];
    if (req.query.batch_id) {
      filters.push(['batch_id', '==', String(req.query.batch_id)]);
    }
    if (isTeacher(req) && !isAdmin(req)) {
      filters.push(['teacher_id', '==', req.user.id]);
    }

    const students = await queryCollection('students', filters, null, 'desc', {
      limit: queryLimit,
      startAfterDocId,
    });
    return res.json(students);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/students/:id
app.get('/api/students/:id', authenticateToken, async (req, res) => {
  try {
    const student = await getDocById('students', req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });

    // Isolation checks
    if (isStudent(req) && req.user.student_id !== student.id && req.user.email !== student.email) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (isParent(req) && req.user.student_id !== student.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    if (isTeacher(req) && !isAdmin(req) && student.teacher_id && student.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    return res.json({
      ...student,
      rollNumber: student.roll_number || student.rollNumber
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/students
app.post('/api/students', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { name, roll_number, email, phone, parent_phone, batch_id } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const id = `std_${randomUUID()}`;
  const data = {
    id,
    name,
    roll_number: roll_number || `MEC-${Date.now().toString().slice(-4)}`,
    email: (email || '').toLowerCase().trim(),
    phone: phone || '',
    parent_phone: parent_phone || '',
    batch_id: batch_id || null,
    status: 'active',
    joined_date: new Date().toISOString().split('T')[0],
    teacher_id: req.user.id
  };

  try {
    await setDocById('students', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/students/:id
app.put('/api/students/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('students', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Student not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to modify this student record' });
    }

    await updateDocById('students', req.params.id, req.body);
    const updated = await getDocById('students', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/students/:id
app.delete('/api/students/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('students', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Student not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this student record' });
    }

    await deleteDocById('students', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. ATTENDANCE API
// ==========================================

// GET /api/attendance — Server-side filtered & bounded query
app.get('/api/attendance', async (req, res) => {
  try {
    const queryLimit = Math.min(Math.max(1, Number(req.query.limit) || 250), 500);
    const startAfterDocId = req.query.startAfter ? String(req.query.startAfter) : undefined;
    const { batch_id, date, student_id } = req.query;

    if (isStudent(req) || isParent(req)) {
      const studentId = req.user.student_id;
      if (!studentId) return res.json([]);
      const filters = [['student_id', '==', studentId]];
      if (date) filters.push(['date', '==', String(date)]);
      const records = await queryCollection('attendance', filters, 'date', 'desc', {
        limit: queryLimit,
        startAfterDocId,
      });
      return res.json(records);
    }

    const filters = [];
    if (batch_id) filters.push(['batch_id', '==', String(batch_id)]);
    if (date) filters.push(['date', '==', String(date)]);
    if (student_id) filters.push(['student_id', '==', String(student_id)]);
    if (isTeacher(req) && !isAdmin(req) && filters.length === 0) {
      filters.push(['teacher_id', '==', req.user.id]);
    }

    let records = await queryCollection('attendance', filters, 'date', 'desc', {
      limit: queryLimit,
      startAfterDocId,
    });

    if (isTeacher(req) && !isAdmin(req)) {
      records = records.filter(r => !r.teacher_id || r.teacher_id === req.user.id);
    }

    return res.json(records);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/attendance/bulk
app.post('/api/attendance/bulk', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { records, date: topDate, batch_id: topBatchId } = req.body;
  if (!Array.isArray(records) || records.length === 0) {
    return res.status(400).json({ error: 'Records array required' });
  }

  const enriched = records.map(r => ({
    ...r,
    date: r.date || topDate || new Date().toISOString().split('T')[0],
    batch_id: r.batch_id || topBatchId || 'general'
  }));

  try {
    const saved = await saveBulkAttendance(enriched, req.user.id);
    return res.json({ success: true, count: saved.length });
  } catch (err) {
    return res.status(500).json({ error: 'Bulk attendance save failed: ' + err.message });
  }
});

// ==========================================
// 5. ASSIGNMENTS & HOMEWORK SUBMISSIONS
// ==========================================

// GET /api/assignments
app.get('/api/assignments', async (req, res) => {
  try {
    let assignments = await queryCollection('assignments');
    if (req.user && isTeacher(req) && !isAdmin(req)) {
      assignments = assignments.filter(a => !a.teacher_id || a.teacher_id === req.user.id);
    }
    return res.json(assignments);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/assignments
app.post('/api/assignments', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { title, description, batch_id, due_date, total_marks } = req.body;
  if (!title || !batch_id) return res.status(400).json({ error: 'Title and batch_id are required' });

  const id = `asgn_${randomUUID()}`;
  const data = {
    id,
    title,
    description: description || '',
    batch_id,
    due_date: due_date || '',
    total_marks: Number(total_marks) || 100,
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('assignments', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/assignments/:id/submissions
app.get('/api/assignments/:id/submissions', async (req, res) => {
  try {
    let submissions = await queryCollection('assignment_submissions', [['assignment_id', '==', req.params.id]]);
    if (isStudent(req)) {
      submissions = submissions.filter(s => s.student_id === req.user.student_id);
    }
    return res.json(submissions);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/submissions (Student submits assignment)
app.post('/api/submissions', authenticateToken, authorizeRole('STUDENT', 'TEACHER', 'ADMIN'), async (req, res) => {
  const { assignment_id, file_url } = req.body;
  if (!assignment_id) return res.status(400).json({ error: 'assignment_id is required' });

  let effectiveStudentId = req.body.student_id;
  if (isStudent(req)) {
    effectiveStudentId = req.user.student_id;
  }
  if (!effectiveStudentId) return res.status(400).json({ error: 'student_id is required' });

  const id = `sub_${randomUUID()}`;
  const data = {
    id,
    assignment_id,
    student_id: effectiveStudentId,
    file_url: file_url || '',
    submitted_at: new Date().toISOString(),
    marks: isTeacher(req) ? (req.body.marks || null) : null,
    marks_obtained: isTeacher(req) ? (req.body.marks_obtained || req.body.marks || null) : null,
    feedback: isTeacher(req) ? (req.body.feedback || null) : null
  };

  try {
    await setDocById('assignment_submissions', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/assignments/:id
app.put('/api/assignments/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('assignments', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Assignment not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id && existing.teacherId && existing.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to modify this assignment' });
    }

    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    await updateDocById('assignments', req.params.id, updates);
    const updated = await getDocById('assignments', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/assignments/:id
app.delete('/api/assignments/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('assignments', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Assignment not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id && existing.teacherId && existing.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this assignment' });
    }

    await deleteDocById('assignments', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/assignment-templates
app.get('/api/assignment-templates', async (req, res) => {
  try {
    const templates = await queryCollection('assignment_templates');
    return res.json(templates);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/assignment-templates
app.post('/api/assignment-templates', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const id = req.body.id || `tmpl_${randomUUID()}`;
    const data = { ...req.body, id, teacher_id: req.user.id, createdAt: new Date().toISOString() };
    await setDocById('assignment_templates', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/assignment-templates/:id
app.delete('/api/assignment-templates/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    await deleteDocById('assignment_templates', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. EXAMS & MARKS
// ==========================================

// Helper: Firestore subcollection ref for independent per-student exam sessions
function getExamSessionRef(examId, studentId) {
  return firestore.collection('exams').doc(String(examId)).collection('sessions').doc(String(studentId));
}

// Helper: Read a student session from subcollection with backward-compatible fallback to legacy liveSessions
async function readExamSession(exam, examId, studentId) {
  const snap = await getExamSessionRef(examId, studentId).get();
  if (snap.exists) {
    return stripLegacySelfieFields(snap.data());
  }
  const legacy = exam?.liveSessions?.[studentId];
  return legacy ? stripLegacySelfieFields(legacy) : null;
}

// Helper: Read all sessions for an exam (subcollection + legacy fallback for historical records)
async function readAllExamSessions(exam, examId) {
  const sessionsMap = {};
  if (exam?.liveSessions && typeof exam.liveSessions === 'object') {
    Object.entries(exam.liveSessions).forEach(([sid, data]) => {
      sessionsMap[sid] = stripLegacySelfieFields(data);
    });
  }
  const qs = await firestore.collection('exams').doc(String(examId)).collection('sessions').get();
  qs.forEach((doc) => {
    sessionsMap[doc.id] = stripLegacySelfieFields(doc.data());
  });
  return sessionsMap;
}

// Helper: Check if a student account is active (allows when student doc has no explicit inactive status)
async function isStudentAccountActive(studentId) {
  if (!studentId) return false;
  const studentDoc = await getDocById('students', studentId);
  if (!studentDoc) return true; // Fallback when linked only via users collection
  const status = String(studentDoc.status || 'active').toLowerCase();
  if (['inactive', 'disabled', 'suspended', 'archived'].includes(status)) {
    return false;
  }
  if (studentDoc.isActive === false || studentDoc.active === false) {
    return false;
  }
  return true;
}

// Helper: Check if caller is authorized to manage this exam
function canManageExam(exam, req) {
  if (isAdmin(req)) return true;
  if (!isTeacher(req)) return false;
  const ownerId = exam?.teacher_id || exam?.teacherId;
  return !ownerId || ownerId === req.user.id;
}

// Helper: sanitize exam payload for student/parent callers to prevent leaks
function sanitizeExamForViewer(exam, req) {
  if (!exam || (!isStudent(req) && !isParent(req))) {
    return exam;
  }
  const myStudentId = req.user?.student_id ? String(req.user.student_id) : String(req.user?.id || '');
  const isPublished = exam.isQuestionPublished === true;
  const myLegacySession = myStudentId && exam.liveSessions ? exam.liveSessions[myStudentId] : undefined;

  const sanitizedQuestions = Array.isArray(exam.questions)
    ? exam.questions.map(({ correctOptionId, ...rest }) => rest)
    : undefined;

  const { entryPin, ...safeExam } = exam;

  return {
    ...safeExam,
    // Expose only whether a PIN is required — never leak the PIN value
    requiresEntryPin: Boolean(entryPin && String(entryPin).trim().length > 0),
    // Never expose unpublished question paper URL in list responses
    questionFileUrl: isPublished ? exam.questionFileUrl : undefined,
    // Only expose sanitized questions (no correctOptionId) if published
    questions: isPublished ? sanitizedQuestions : undefined,
    // Never leak other students' live sessions or legacy selfie fields
    liveSessions: myLegacySession ? { [myStudentId]: stripLegacySelfieFields(myLegacySession) } : {},
  };
}

// GET /api/exams — Server-side filtered & bounded query
app.get('/api/exams', async (req, res) => {
  try {
    const queryLimit = Math.min(Math.max(1, Number(req.query.limit) || 100), 250);
    const startAfterDocId = req.query.startAfter ? String(req.query.startAfter) : undefined;
    const filters = [];

    if (req.query.batch_id) {
      filters.push(['batch_id', '==', String(req.query.batch_id)]);
    }

    if (req.user && (isStudent(req) || isParent(req))) {
      filters.push(['status', 'in', ['published', 'completed']]);
      const exams = await queryCollection('exams', filters, 'date', 'desc', {
        limit: queryLimit,
        startAfterDocId,
      });
      return res.json(exams.map(e => sanitizeExamForViewer(e, req)));
    }

    if (req.user && isTeacher(req) && !isAdmin(req)) {
      filters.push(['teacher_id', '==', req.user.id]);
    }

    const exams = await queryCollection('exams', filters, 'date', 'desc', {
      limit: queryLimit,
      startAfterDocId,
    });
    return res.json(exams);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/exams/:id/paper — Protected question paper access (whitelist + schedule + active session)
app.get('/api/exams/:id/paper', authenticateToken, async (req, res) => {
  try {
    const exam = await getDocById('exams', req.params.id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const isPrivileged = canManageExam(exam, req);
    const isPublished = exam.isQuestionPublished === true;

    if (!isPrivileged && !isPublished) {
      if (!isStudent(req)) {
        return res.status(403).json({ error: 'Not authorized to view this exam paper.' });
      }
      const studentId = String(req.user.student_id || req.user.id || '');
      const isActive = await isStudentAccountActive(studentId);
      if (!isActive) {
        return res.status(403).json({ error: 'Your student account is inactive.' });
      }
      const whitelisted = Array.isArray(exam.whitelistedStudentIds) ? exam.whitelistedStudentIds : [];
      if (!whitelisted.includes(studentId)) {
        return res.status(403).json({ error: 'You are not whitelisted for this exam.' });
      }
      const windowStatus = getServerExamWindowState(exam, Date.now());
      if (windowStatus.state === 'before') {
        return res.status(403).json({ error: 'Exam has not started yet.' });
      }
      if (windowStatus.state === 'ended') {
        return res.status(403).json({ error: 'Exam window has closed.' });
      }
      const session = await readExamSession(exam, req.params.id, studentId);
      if (!session || session.status !== 'in_exam') {
        return res.status(403).json({ error: 'Exam session must be active to access the question paper.' });
      }
    }

    const questions = Array.isArray(exam.questions)
      ? (isPrivileged ? exam.questions : exam.questions.map(({ correctOptionId, ...rest }) => rest))
      : [];

    return res.json({
      questionFileUrl: exam.questionFileUrl || undefined,
      questionFileType: exam.questionFileType || undefined,
      questions,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/exams/:id/my-session — Narrow single-document read for student polling
app.get('/api/exams/:id/my-session', authenticateToken, async (req, res) => {
  try {
    const examId = req.params.id;
    const exam = await getDocById('exams', examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const studentId = isStudent(req)
      ? String(req.user.student_id || req.user.id)
      : String(req.query?.studentId || req.user.student_id || req.user.id);

    const serverNowMs = Date.now();
    const session = await readExamSession(exam, examId, studentId);
    if (!session) {
      return res.json({ session: null, serverNowMs });
    }

    const defaultDurationSeconds = (Number(exam.duration) || 60) * 60;
    const remainingSeconds = computeServerRemainingSeconds(session, defaultDurationSeconds, serverNowMs);

    return res.json({
      serverNowMs,
      session: {
        ...session,
        remainingSeconds,
        remainingTime: remainingSeconds,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Short 4-second per-exam in-memory cache for GET /api/exams/:id/live-status
// Always checked strictly AFTER authentication, role check, and canManageExam().
const LIVE_STATUS_CACHE_TTL_MS = 4000;
const liveStatusCache = new Map();

function invalidateLiveStatusCache(examId) {
  if (!examId) return;
  liveStatusCache.delete(String(examId));
}

// GET /api/exams/:id/live-status — Ultra-lightweight teacher monitor endpoint
// Excludes full answers, full activityLog, PDFs, attachments, and binary/base64 payloads.
app.get('/api/exams/:id/live-status', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const examId = req.params.id;
    const exam = await getDocById('exams', examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(exam, req)) {
      return res.status(403).json({ error: 'Unauthorized to monitor this exam' });
    }

    const serverNowMs = Date.now();
    const cached = liveStatusCache.get(String(examId));
    if (cached && cached.expiresAtMs > serverNowMs) {
      return res.json(cached.payload);
    }

    const defaultDurationSeconds = (Number(exam.duration) || 60) * 60;
    const rawSessions = await readAllExamSessions(exam, examId);
    const sessions = {};

    Object.entries(rawSessions).forEach(([sid, s]) => {
      const rem = computeServerRemainingSeconds(s, defaultDurationSeconds, serverNowMs);
      sessions[sid] = {
        studentId: s.studentId || sid,
        studentName: s.studentName || 'Student',
        rollNumber: s.rollNumber || '',
        status: s.status || 'not_started',
        lastActivityAt: s.lastActivityAt || s.lastActiveAt,
        lastActiveAt: s.lastActiveAt || s.lastActivityAt,
        lastHeartbeatAt: s.lastHeartbeatAt,
        lastHeartbeatAtMs: s.lastHeartbeatAtMs,
        submittedAt: s.submittedAt,
        connectionStatus: s.isOffline ? 'disconnected' : (s.connectionStatus || 'connected'),
        isOffline: Boolean(s.isOffline),
        currentQuestion: s.currentQuestion || 1,
        remainingSeconds: rem,
        remainingTime: rem,
        tabSwitchCount: Number(s.tabSwitchCount) || 0,
        violationCount: Number(s.violationCount) || 0,
        fullscreenExits: Number(s.fullscreenExits) || 0,
        multiMonitorDetected: Boolean(s.multiMonitorDetected),
        lockReason: s.lockReason,
        lastOfflineGapSeconds: s.lastOfflineGapSeconds,
        offlineDisconnectCount: Array.isArray(s.offlineDisconnects) ? s.offlineDisconnects.length : 0,
        activityCount: Array.isArray(s.activityLog) ? s.activityLog.length : 0,
      };
    });

    const windowStatus = getServerExamWindowState(exam, serverNowMs);
    const payload = {
      serverNowMs,
      exam: {
        id: exam.id,
        title: exam.title,
        status: exam.status,
        scheduledDate: exam.scheduledDate || exam.date,
        scheduledTime: exam.scheduledTime,
        duration: exam.duration,
        startMs: windowStatus.startMs,
        endMs: windowStatus.endMs,
      },
      sessions,
    };

    liveStatusCache.set(String(examId), {
      payload,
      expiresAtMs: serverNowMs + LIVE_STATUS_CACHE_TTL_MS,
    });

    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/exams/:id/sessions/:studentId/activity — On-demand activity log fetch
app.get('/api/exams/:id/sessions/:studentId/activity', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const { id: examId, studentId } = req.params;
    const exam = await getDocById('exams', examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(exam, req)) {
      return res.status(403).json({ error: 'Unauthorized to view this activity log' });
    }
    const session = await readExamSession(exam, examId, studentId);
    return res.json({
      studentId,
      activityLog: Array.isArray(session?.activityLog) ? session.activityLog : [],
      offlineDisconnects: Array.isArray(session?.offlineDisconnects) ? session.offlineDisconnects : [],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/exams/:id/sessions — Narrow teacher monitor endpoint (independent subcollection)
app.get('/api/exams/:id/sessions', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const examId = req.params.id;
    const exam = await getDocById('exams', examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(exam, req)) {
      return res.status(403).json({ error: 'Unauthorized to monitor this exam' });
    }

    const serverNowMs = Date.now();
    const defaultDurationSeconds = (Number(exam.duration) || 60) * 60;
    const rawSessions = await readAllExamSessions(exam, examId);
    const sessions = {};

    Object.entries(rawSessions).forEach(([sid, s]) => {
      const rem = computeServerRemainingSeconds(s, defaultDurationSeconds, serverNowMs);
      sessions[sid] = {
        ...s,
        remainingSeconds: rem,
        remainingTime: rem,
      };
    });

    return res.json({
      serverNowMs,
      sessions,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Allowed fields for PUT /api/exams/:id (never allows overwriting id, teacher_id, created_at, or liveSessions)
const ALLOWED_EXAM_UPDATE_FIELDS = new Set([
  'title',
  'paperCode',
  'academicClass',
  'maximumMarks',
  'passingMarks',
  'total_marks',
  'passing_marks',
  'examType',
  'status',
  'description',
  'instructions',
  'duration',
  'sections',
  'syllabusCoverage',
  'targetBatchId',
  'targetBatchName',
  'batch_id',
  'scheduledDate',
  'scheduledTime',
  'date',
  'room',
  'questionFileUrl',
  'questionFileType',
  'questions',
  'isSafeExamEnabled',
  'maxGraceStrikes',
  'entryPin',
  'requiresEntryPin',
  'whitelistedStudentIds',
  'isQuestionPublished',
  'publishedAt',
]);

// POST /api/exams
app.post('/api/exams', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { title, batch_id, date, total_marks, passing_marks, description } = req.body;
  if (!title || !batch_id) return res.status(400).json({ error: 'Title and batch_id are required' });

  const requestedId = req.body.id ? String(req.body.id).trim() : '';
  const id = requestedId || `exam_${randomUUID()}`;

  try {
    // Prevent overwriting an existing exam document via POST
    if (requestedId) {
      const existingDoc = await getDocById('exams', id);
      if (existingDoc) {
        if (!canManageExam(existingDoc, req)) {
          return res.status(403).json({ error: 'Unauthorized: exam ID already belongs to another teacher.' });
        }
        return res.status(409).json({ error: 'Exam with this ID already exists. Use PUT to update it.' });
      }
    }

    const { liveSessions, ...safeBody } = req.body || {};
    const data = {
      ...safeBody,
      id,
      title,
      batch_id,
      date: date || new Date().toISOString().split('T')[0],
      total_marks: Number(total_marks) || 100,
      passing_marks: Number(passing_marks) || 40,
      description: description || '',
      isQuestionPublished: Boolean(safeBody.isQuestionPublished),
      maxGraceStrikes: Number(safeBody.maxGraceStrikes) || 3,
      teacher_id: req.user.id,
      created_at: safeBody.createdAt || new Date().toISOString(),
    };

    await setDocById('exams', id, data, false);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/exams/:id/marks
app.get('/api/exams/:id/marks', async (req, res) => {
  try {
    let marks = await queryCollection('exam_marks', [['exam_id', '==', req.params.id]]);

    if (isStudent(req) || isParent(req)) {
      const studentId = req.user.student_id;
      if (!studentId) return res.json([]);
      marks = marks.filter(m => m.student_id === studentId);
    }

    return res.json(marks);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/exams/:id/marks
app.post('/api/exams/:id/marks', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { marks } = req.body;
  if (!Array.isArray(marks) || marks.length === 0) {
    return res.status(400).json({ error: 'Marks array is required' });
  }

  const exam_id = req.params.id;
  try {
    const exam = await getDocById('exams', exam_id);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(exam, req)) {
      return res.status(403).json({ error: 'Unauthorized to enter marks for this exam' });
    }

    const batch = firestore.batch();
    for (const item of marks) {
      const markId = `mark_${exam_id}_${item.student_id}`;
      const docRef = firestore.collection('exam_marks').doc(markId);
      batch.set(docRef, {
        id: markId,
        exam_id,
        student_id: item.student_id,
        marks_obtained: Number(item.marks_obtained) || 0,
        remarks: item.remarks || '',
        teacher_id: req.user.id
      }, { merge: true });
    }

    await batch.commit();
    return res.json({ success: true, count: marks.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/exams/:id — Never overwrites live student sessions
app.put('/api/exams/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('exams', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(existing, req)) {
      return res.status(403).json({ error: 'Unauthorized to modify this exam' });
    }

    const updates = { updatedAt: new Date().toISOString() };
    Object.keys(req.body || {}).forEach((key) => {
      if (ALLOWED_EXAM_UPDATE_FIELDS.has(key)) {
        updates[key] = req.body[key];
      }
    });
    await updateDocById('exams', req.params.id, updates);
    const updated = await getDocById('exams', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/exams/:id/session/teacher-action — Atomic per-student subcollection actions
app.post('/api/exams/:id/session/teacher-action', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const examId = req.params.id;
  const { action, studentId, extraMinutes } = req.body || {};

  if (!action) {
    return res.status(400).json({ error: 'Action is required' });
  }

  try {
    const exam = await getDocById('exams', examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(exam, req)) {
      return res.status(403).json({ error: 'Unauthorized to modify this exam' });
    }

    const serverNowMs = Date.now();
    const serverNowIso = new Date(serverNowMs).toISOString();
    const defaultDurationSeconds = (Number(exam.duration) || 60) * 60;
    const extraSeconds = (Number(extraMinutes) || 0) * 60;

    if (action === 'unlock_student') {
      if (!studentId) return res.status(400).json({ error: 'studentId is required' });
      const s = await readExamSession(exam, examId, studentId);
      if (s) {
        const updated = { ...s, status: 'in_exam', lockReason: undefined, lastActiveAt: serverNowIso, lastActivityAt: serverNowIso };
        await getExamSessionRef(examId, studentId).set(updated, { merge: true });
      }
    } else if (action === 'unlock_all') {
      const all = await readAllExamSessions(exam, examId);
      const batch = firestore.batch();
      let count = 0;
      Object.entries(all).forEach(([sid, s]) => {
        if (s?.status === 'locked') {
          batch.set(
            getExamSessionRef(examId, sid),
            { ...s, status: 'in_exam', lockReason: undefined, lastActiveAt: serverNowIso, lastActivityAt: serverNowIso },
            { merge: true }
          );
          count += 1;
        }
      });
      if (count > 0) await batch.commit();
    } else if (action === 'add_extra_time') {
      if (!studentId || extraSeconds <= 0) return res.status(400).json({ error: 'Valid studentId and extraMinutes required' });
      const s = await readExamSession(exam, examId, studentId);
      if (s) {
        const nextExtra = (Number(s.extraSeconds) || 0) + extraSeconds;
        const base = { ...s, extraSeconds: nextExtra, lastActiveAt: serverNowIso, lastActivityAt: serverNowIso };
        const rem = computeServerRemainingSeconds(base, defaultDurationSeconds, serverNowMs);
        await getExamSessionRef(examId, studentId).set(
          { ...base, remainingSeconds: rem, remainingTime: rem, status: s.status === 'completed' && rem > 0 ? 'in_exam' : s.status },
          { merge: true }
        );
      }
    } else if (action === 'add_batch_extra_time') {
      if (extraSeconds <= 0) return res.status(400).json({ error: 'Valid extraMinutes required' });
      const all = await readAllExamSessions(exam, examId);
      const batch = firestore.batch();
      let count = 0;
      Object.entries(all).forEach(([sid, s]) => {
        if (s && (s.status === 'in_exam' || s.status === 'locked')) {
          const nextExtra = (Number(s.extraSeconds) || 0) + extraSeconds;
          const base = { ...s, extraSeconds: nextExtra, lastActiveAt: serverNowIso, lastActivityAt: serverNowIso };
          const rem = computeServerRemainingSeconds(base, defaultDurationSeconds, serverNowMs);
          batch.set(getExamSessionRef(examId, sid), { ...base, remainingSeconds: rem, remainingTime: rem }, { merge: true });
          count += 1;
        }
      });
      if (count > 0) await batch.commit();
    } else if (action === 'force_complete') {
      if (!studentId) return res.status(400).json({ error: 'studentId is required' });
      const s = await readExamSession(exam, examId, studentId);
      if (s) {
        const nextLog = mergeActivityEvents(s.activityLog, [{ type: 'exam_submitted', timestamp: serverNowIso, detail: 'Collected by teacher' }], serverNowIso);
        await getExamSessionRef(examId, studentId).set(
          { ...s, status: 'completed', submittedAt: serverNowIso, remainingSeconds: 0, remainingTime: 0, activityLog: nextLog, lastActiveAt: serverNowIso, lastActivityAt: serverNowIso },
          { merge: true }
        );
      }
    } else {
      return res.status(400).json({ error: `Unknown action: ${action}` });
    }

    const sessions = await readAllExamSessions(exam, examId);
    invalidateLiveStatusCache(examId);
    return res.json({
      success: true,
      serverNowMs,
      sessions,
      liveSessions: sessions, // Backward-compatible alias
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/exams/:id
app.delete('/api/exams/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('exams', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Exam not found' });
    if (!canManageExam(existing, req)) {
      return res.status(403).json({ error: 'Unauthorized to delete this exam' });
    }

    await deleteDocById('exams', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/exams/:id/session/start — Independent subcollection doc + full server verification
app.post('/api/exams/:id/session/start', authenticateToken, async (req, res) => {
  const examId = req.params.id;
  const requestedStudentId = req.body?.studentId ? String(req.body.studentId) : '';
  const studentId = isStudent(req)
    ? String(req.user.student_id || req.user.id)
    : (requestedStudentId || String(req.user.student_id || req.user.id));

  if (isStudent(req) && requestedStudentId && requestedStudentId !== studentId) {
    return res.status(403).json({ error: 'Cannot start exam session for another student' });
  }

  try {
    const serverNowMs = Date.now();
    const serverNowIso = new Date(serverNowMs).toISOString();
    const incomingToken = req.body?.sessionToken ? String(req.body.sessionToken).slice(0, 128) : undefined;
    const incomingDeviceId = req.body?.deviceId ? String(req.body.deviceId).slice(0, 100) : undefined;
    const multiMonitorDetected = Boolean(req.body?.multiMonitorDetected);
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const pinDocId = buildPinAttemptDocId(examId, studentId, clientIp);

    // 1. Verify student account is active
    if (isStudent(req)) {
      const isActive = await isStudentAccountActive(studentId);
      if (!isActive) {
        return res.status(403).json({ error: 'Your student account is inactive or suspended.' });
      }
      // 2. Check Firestore-backed PIN brute-force rate limit
      const rateCheck = await checkFirestorePinRateLimit(firestore, pinDocId, serverNowMs);
      if (rateCheck.blocked) {
        return res.status(429).json({
          error: `Too many wrong PIN attempts. Please try again in ${Math.ceil(rateCheck.retryAfterSeconds / 60)} minute(s).`,
          code: 'PIN_RATE_LIMITED',
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        });
      }
    }

    const result = await firestore.runTransaction(async (tx) => {
      const examRef = firestore.collection('exams').doc(String(examId));
      const sessionRef = getExamSessionRef(examId, studentId);
      const [examSnap, sessionSnap] = await Promise.all([tx.get(examRef), tx.get(sessionRef)]);

      if (!examSnap.exists) return { notFound: true };

      const exam = examSnap.data() || {};
      const defaultDurationSeconds = (Number(exam.duration) || 60) * 60;
      const existing = sessionSnap.exists
        ? stripLegacySelfieFields(sessionSnap.data())
        : (exam.liveSessions?.[studentId] ? stripLegacySelfieFields(exam.liveSessions[studentId]) : null);

      // 3. Enforce student whitelist
      if (isStudent(req)) {
        const whitelisted = Array.isArray(exam.whitelistedStudentIds) ? exam.whitelistedStudentIds : [];
        const isPublished = exam.status === 'published';
        if ((!isPublished || whitelisted.length > 0) && !whitelisted.includes(studentId)) {
          return { forbidden: 'Access denied: you are not whitelisted for this exam.' };
        }
      }

      // 4. For new student starts, enforce Asia/Kolkata schedule gate and Entry PIN
      const isResume = Boolean(existing && (existing.startedAtMs || existing.startedAt));
      if (isStudent(req) && !isResume) {
        const windowStatus = getServerExamWindowState(exam, serverNowMs);
        if (windowStatus.state === 'before') {
          return { forbidden: 'Exam has not started yet. Please wait for the countdown to finish.' };
        }
        if (windowStatus.state === 'ended') {
          return { forbidden: 'Exam entry window has closed.' };
        }
        const configuredPin = exam.entryPin ? String(exam.entryPin).trim() : '';
        if (configuredPin) {
          const suppliedPin = req.body?.entryPin ? String(req.body.entryPin).trim() : '';
          if (suppliedPin !== configuredPin) {
            return { invalidPin: true };
          }
        }
      }

      let session;
      if (isResume) {
        const preservedStartMs = Number(existing.startedAtMs) || Date.parse(existing.startedAt) || serverNowMs;
        const remainingSeconds = computeServerRemainingSeconds(
          { ...existing, startedAtMs: preservedStartMs },
          defaultDurationSeconds,
          serverNowMs
        );
        const status =
          remainingSeconds <= 0
            ? 'completed'
            : (existing.status === 'not_started' ? 'in_exam' : existing.status);

        session = {
          ...existing,
          examId,
          studentId,
          studentName: existing.studentName || req.body?.studentName || req.user.name || 'Student',
          rollNumber: existing.rollNumber || req.body?.rollNumber || '',
          startedAtMs: preservedStartMs,
          startedAt: existing.startedAt || new Date(preservedStartMs).toISOString(),
          durationSeconds: Number(existing.durationSeconds) || defaultDurationSeconds,
          extraSeconds: Number(existing.extraSeconds) || 0,
          remainingSeconds,
          remainingTime: remainingSeconds,
          connectionStatus: 'connected',
          status,
          sessionToken: incomingToken || existing.sessionToken,
          deviceId: incomingDeviceId || existing.deviceId,
          lastHeartbeatAt: serverNowIso,
          lastHeartbeatAtMs: serverNowMs,
          isOffline: false,
          multiMonitorDetected: Boolean(existing.multiMonitorDetected || multiMonitorDetected),
          multiMonitorDetectedAt: existing.multiMonitorDetectedAt || (multiMonitorDetected ? serverNowIso : undefined),
          lastActiveAt: serverNowIso,
          lastActivityAt: serverNowIso,
        };
      } else {
        session = {
          examId,
          studentId,
          studentName: req.body?.studentName || req.user.name || 'Student',
          rollNumber: req.body?.rollNumber || '',
          status: 'in_exam',
          startedAtMs: serverNowMs,
          startedAt: serverNowIso,
          durationSeconds: defaultDurationSeconds,
          extraSeconds: 0,
          remainingSeconds: defaultDurationSeconds,
          remainingTime: defaultDurationSeconds,
          currentQuestion: 1,
          connectionStatus: 'connected',
          violationCount: 0,
          tabSwitchCount: 0,
          fullscreenExits: 0,
          sessionToken: incomingToken,
          deviceId: incomingDeviceId,
          lastHeartbeatAt: serverNowIso,
          lastHeartbeatAtMs: serverNowMs,
          isOffline: false,
          offlineDisconnects: [],
          answers: {},
          activityLog: [{ type: 'exam_started', timestamp: serverNowIso }],
          multiMonitorDetected,
          multiMonitorDetectedAt: multiMonitorDetected ? serverNowIso : undefined,
          lastActiveAt: serverNowIso,
          lastActivityAt: serverNowIso,
        };
      }

      tx.set(sessionRef, session, { merge: false });
      return { session, serverNowMs, clearedPin: Boolean(isStudent(req) && !isResume && exam.entryPin) };
    });

    if (result.notFound) return res.status(404).json({ error: 'Exam not found' });
    if (result.forbidden) return res.status(403).json({ error: result.forbidden });
    if (result.invalidPin) {
      await recordFirestoreWrongPin(firestore, pinDocId, serverNowMs);
      return res.status(403).json({ error: 'Invalid 4-digit Classroom Entry PIN.', code: 'INVALID_PIN' });
    }
    if (result.clearedPin) {
      await clearFirestorePinAttempts(firestore, pinDocId);
    }
    invalidateLiveStatusCache(examId);

    return res.json({
      success: true,
      serverNowMs: result.serverNowMs,
      session: result.session,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/exams/:id/session/sync — Validated heartbeat, answers, and activity log on independent doc
app.post('/api/exams/:id/session/sync', authenticateToken, async (req, res) => {
  const examId = req.params.id;
  const requestedStudentId = req.body?.studentId ? String(req.body.studentId) : '';
  const studentId = isStudent(req)
    ? String(req.user.student_id || req.user.id)
    : (requestedStudentId || String(req.user.student_id || req.user.id));

  if (isStudent(req) && requestedStudentId && requestedStudentId !== studentId) {
    return res.status(403).json({ error: 'Cannot sync exam session for another student' });
  }

  try {
    const serverNowMs = Date.now();
    const serverNowIso = new Date(serverNowMs).toISOString();

    const result = await firestore.runTransaction(async (tx) => {
      const examRef = firestore.collection('exams').doc(String(examId));
      const sessionRef = getExamSessionRef(examId, studentId);
      const [examSnap, sessionSnap] = await Promise.all([tx.get(examRef), tx.get(sessionRef)]);

      if (!examSnap.exists) return { notFound: true };

      const exam = examSnap.data() || {};
      const defaultDurationSeconds = (Number(exam.duration) || 60) * 60;
      const existing = sessionSnap.exists
        ? stripLegacySelfieFields(sessionSnap.data())
        : (exam.liveSessions?.[studentId] ? stripLegacySelfieFields(exam.liveSessions[studentId]) : null);

      if (!existing) {
        return { session: null, serverNowMs };
      }

      // Single-device session lock check: reject stale tab overwrites!
      const incomingToken = req.body?.sessionToken ? String(req.body.sessionToken) : undefined;
      if (incomingToken && existing.sessionToken && incomingToken !== existing.sessionToken) {
        return { conflict: true, session: existing, serverNowMs };
      }

      // Strict answer payload validation
      const answerValidation = validateExamAnswers(req.body?.answers, exam.questions);
      if (!answerValidation.valid) {
        return { badRequest: answerValidation.error };
      }

      const remainingSeconds = computeServerRemainingSeconds(existing, defaultDurationSeconds, serverNowMs);
      const clientStatus = req.body?.status;
      const clientViolations = Number(req.body?.violationCount);

      // Students can only escalate status to locked or completed (never self-unlock or modify marks)
      let nextStatus = existing.status;
      let timeoutEvent = null;
      if (remainingSeconds <= 0 && existing.status !== 'completed') {
        nextStatus = 'completed';
        timeoutEvent = { type: 'session_timeout', timestamp: serverNowIso };
      } else if (clientStatus === 'locked' || clientStatus === 'completed') {
        nextStatus = clientStatus;
      } else if (!isStudent(req) && clientStatus === 'in_exam') {
        nextStatus = 'in_exam';
      }

      const sanitizedDisconnect = sanitizeOfflineDisconnect(
        req.body?.offlineDisconnect,
        defaultDurationSeconds,
        serverNowIso
      );
      const prevDisconnects = Array.isArray(existing.offlineDisconnects) ? existing.offlineDisconnects : [];
      const nextDisconnects = sanitizedDisconnect
        ? [...prevDisconnects, sanitizedDisconnect].slice(-20)
        : prevDisconnects;

      const lastOfflineGapSeconds = sanitizedDisconnect
        ? sanitizedDisconnect.durationSeconds
        : existing.lastOfflineGapSeconds;

      const sanitizedLockReason = sanitizeLockReason(req.body?.lockReason);
      const multiMonitorDetected = Boolean(existing.multiMonitorDetected || req.body?.multiMonitorDetected);
      const clientFullscreenExits = Number(req.body?.fullscreenExits);
      const nextFullscreenExits = Number.isFinite(clientFullscreenExits)
        ? Math.max(Number(existing.fullscreenExits) || 0, clientFullscreenExits)
        : (Number(existing.fullscreenExits) || 0);

      const clientTabSwitches = Number(req.body?.tabSwitchCount);
      const nextTabSwitchCount = Number.isFinite(clientTabSwitches)
        ? Math.max(Number(existing.tabSwitchCount) || 0, clientTabSwitches)
        : (Number(existing.tabSwitchCount) || 0);

      const clientCurrentQuestion = Number(req.body?.currentQuestion);
      const nextCurrentQuestion =
        Number.isFinite(clientCurrentQuestion) && clientCurrentQuestion >= 1 && clientCurrentQuestion <= 500
          ? Math.floor(clientCurrentQuestion)
          : (existing.currentQuestion || 1);

      const nextAnswers = answerValidation.answers
        ? { ...(existing.answers || {}), ...answerValidation.answers }
        : (existing.answers || {});

      const incomingEvents = Array.isArray(req.body?.activityEvents) ? [...req.body.activityEvents] : [];
      if (timeoutEvent) incomingEvents.push(timeoutEvent);
      const nextActivityLog = mergeActivityEvents(existing.activityLog, incomingEvents, serverNowIso);

      const isOfflineNow = req.body?.isOffline !== undefined ? Boolean(req.body.isOffline) : false;

      const updatedSession = {
        ...existing,
        examId,
        status: nextStatus,
        submittedAt:
          nextStatus === 'completed' ? (existing.submittedAt || serverNowIso) : existing.submittedAt,
        remainingSeconds,
        remainingTime: remainingSeconds,
        currentQuestion: nextCurrentQuestion,
        connectionStatus: isOfflineNow ? 'disconnected' : 'connected',
        violationCount: Number.isFinite(clientViolations)
          ? Math.max(Number(existing.violationCount) || 0, clientViolations)
          : (Number(existing.violationCount) || 0),
        tabSwitchCount: nextTabSwitchCount,
        fullscreenExits: nextFullscreenExits,
        answers: nextAnswers,
        activityLog: nextActivityLog,
        lockReason: nextStatus === 'locked'
          ? (sanitizedLockReason || existing.lockReason || 'Exam violation detected')
          : existing.lockReason,
        lastHeartbeatAt: serverNowIso,
        lastHeartbeatAtMs: serverNowMs,
        isOffline: isOfflineNow,
        offlineDisconnects: nextDisconnects,
        lastOfflineGapSeconds,
        multiMonitorDetected,
        multiMonitorDetectedAt: existing.multiMonitorDetectedAt || (req.body?.multiMonitorDetected ? serverNowIso : undefined),
        lastActiveAt: serverNowIso,
        lastActivityAt: serverNowIso,
      };

      tx.set(sessionRef, updatedSession, { merge: false });
      return { session: updatedSession, serverNowMs };
    });

    if (result.notFound) return res.status(404).json({ error: 'Exam not found' });
    if (result.badRequest) return res.status(400).json({ error: result.badRequest });
    if (!result.conflict) invalidateLiveStatusCache(examId);

    return res.json({
      success: !result.conflict,
      conflict: Boolean(result.conflict),
      serverNowMs: result.serverNowMs,
      session: result.session,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/exams/:id/session/submit — Explicit student exam submission
app.post('/api/exams/:id/session/submit', authenticateToken, async (req, res) => {
  const examId = req.params.id;
  const studentId = isStudent(req)
    ? String(req.user.student_id || req.user.id)
    : String(req.body?.studentId || req.user.student_id || req.user.id);

  try {
    const serverNowMs = Date.now();
    const serverNowIso = new Date(serverNowMs).toISOString();

    const result = await firestore.runTransaction(async (tx) => {
      const examRef = firestore.collection('exams').doc(String(examId));
      const sessionRef = getExamSessionRef(examId, studentId);
      const [examSnap, sessionSnap] = await Promise.all([tx.get(examRef), tx.get(sessionRef)]);

      if (!examSnap.exists) return { notFound: true };
      const exam = examSnap.data() || {};
      const existing = sessionSnap.exists
        ? stripLegacySelfieFields(sessionSnap.data())
        : (exam.liveSessions?.[studentId] ? stripLegacySelfieFields(exam.liveSessions[studentId]) : null);

      if (!existing) return { notFoundSession: true };

      const answerValidation = validateExamAnswers(req.body?.answers, exam.questions);
      if (!answerValidation.valid) {
        return { badRequest: answerValidation.error };
      }

      const nextAnswers = answerValidation.answers
        ? { ...(existing.answers || {}), ...answerValidation.answers }
        : (existing.answers || {});

      const nextActivityLog = mergeActivityEvents(
        existing.activityLog,
        [{ type: 'exam_submitted', timestamp: serverNowIso, detail: `Submitted with ${Object.keys(nextAnswers).length} answer(s)` }],
        serverNowIso
      );

      const submittedSession = {
        ...existing,
        examId,
        status: 'completed',
        submittedAt: existing.submittedAt || serverNowIso,
        remainingSeconds: 0,
        remainingTime: 0,
        connectionStatus: 'connected',
        isOffline: false,
        answers: nextAnswers,
        activityLog: nextActivityLog,
        lastActiveAt: serverNowIso,
        lastActivityAt: serverNowIso,
      };

      tx.set(sessionRef, submittedSession, { merge: false });
      return { session: submittedSession, serverNowMs };
    });

    if (result.notFound) return res.status(404).json({ error: 'Exam not found' });
    if (result.notFoundSession) return res.status(404).json({ error: 'Exam session not found' });
    if (result.badRequest) return res.status(400).json({ error: result.badRequest });
    invalidateLiveStatusCache(examId);

    return res.json({
      success: true,
      serverNowMs: result.serverNowMs,
      session: result.session,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/exam-results
app.get('/api/exam-results', async (req, res) => {
  try {
    let ledgers = await queryCollection('exam_results');
    if (isStudent(req) || isParent(req)) {
      const studentId = req.user.student_id;
      // Filter out scores belonging to other students for student privacy
      ledgers = ledgers.map(l => {
        const studentScore = (l.scores && studentId) ? l.scores[studentId] : null;
        return {
          ...l,
          scores: studentScore ? { [studentId]: studentScore } : {}
        };
      });
    }
    return res.json(ledgers);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/exam-results
app.post('/api/exam-results', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const ledger = req.body;
    if (!ledger || !ledger.id) {
      return res.status(400).json({ error: 'Valid ledger with id is required' });
    }

    await setDocById('exam_results', ledger.id, {
      ...ledger,
      teacher_id: req.user.id,
      updatedAt: new Date().toISOString()
    });

    return res.status(201).json({ success: true, id: ledger.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/exam-results/:id
app.put('/api/exam-results/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    await updateDocById('exam_results', req.params.id, updates);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. FEES API
// ==========================================

// GET /api/fees — Server-side filtered & bounded query
app.get('/api/fees', async (req, res) => {
  try {
    const queryLimit = Math.min(Math.max(1, Number(req.query.limit) || 200), 500);
    const startAfterDocId = req.query.startAfter ? String(req.query.startAfter) : undefined;

    if (isStudent(req) || isParent(req)) {
      const studentId = req.user.student_id;
      if (!studentId) return res.json([]);
      const fees = await queryCollection('fees', [['student_id', '==', studentId]], 'due_date', 'desc', {
        limit: queryLimit,
        startAfterDocId,
      });
      return res.json(fees);
    }

    const filters = [];
    if (req.query.student_id) filters.push(['student_id', '==', String(req.query.student_id)]);
    if (req.query.batch_id) filters.push(['batch_id', '==', String(req.query.batch_id)]);
    if (req.query.status) filters.push(['status', '==', String(req.query.status)]);
    if (isTeacher(req) && !isAdmin(req) && filters.length === 0) {
      filters.push(['teacher_id', '==', req.user.id]);
    }

    let fees = await queryCollection('fees', filters, 'due_date', 'desc', {
      limit: queryLimit,
      startAfterDocId,
    });

    if (isTeacher(req) && !isAdmin(req)) {
      fees = fees.filter(f => !f.teacher_id || f.teacher_id === req.user.id);
    }

    return res.json(fees);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/fees/record
app.post('/api/fees/record', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { student_id, amount_paid, payment_date, payment_method, remarks, month } = req.body;
  if (!student_id || !amount_paid) {
    return res.status(400).json({ error: 'student_id and amount_paid are required' });
  }

  const id = `fee_${randomUUID()}`;
  const feeData = {
    id,
    student_id,
    amount: Number(amount_paid),
    due_date: month || new Date().toISOString().slice(0, 7),
    status: 'paid',
    payment_date: payment_date || new Date().toISOString().split('T')[0],
    payment_method: payment_method || 'Cash',
    remarks: remarks || '',
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('fees', id, feeData);
    return res.status(201).json({ success: true, fee: feeData });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/fees/:id
app.delete('/api/fees/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const fee = await getDocById('fees', req.params.id);
    if (!fee) return res.status(404).json({ error: 'Fee record not found' });
    if (!isAdmin(req) && fee.teacher_id && fee.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this fee record' });
    }

    await deleteDocById('fees', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 8. DOUBTS, NOTICES, QUESTION BANK, SYLLABUS, DOCUMENTS
// ==========================================

// GET /api/doubts
app.get('/api/doubts', authenticateToken, async (req, res) => {
  try {
    let doubts = await queryCollection('doubts');
    if (isStudent(req)) {
      const sid = req.user.student_id;
      const uid = req.user.id;
      doubts = doubts.filter(d =>
        (sid && (d.student_id === sid || d.studentId === sid)) ||
        (uid && (d.student_user_id === uid || d.studentUserId === uid || d.student_id === uid))
      );
    }
    return res.json(doubts);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/doubts
app.post('/api/doubts', authenticateToken, authorizeRole('STUDENT', 'TEACHER', 'ADMIN'), async (req, res) => {
  const {
    id: clientId,
    title,
    topic,
    description,
    question,
    questionText,
    latex_formula,
    batch_id,
    batchName,
    className,
    student_name,
    studentName,
    studentEmail,
    attachment_url,
    attachmentUrl,
    teacher_id,
    teacherId,
  } = req.body || {};

  const finalQuestion = String(question || questionText || description || '').trim();
  const finalTopic = String(topic || title || 'Mathematics Problem').trim();
  if (!finalQuestion && !finalTopic) {
    return res.status(400).json({ error: 'Question is required' });
  }

  const effectiveStudentId = isStudent(req)
    ? (req.user.student_id || req.body?.student_id || req.user.id)
    : (req.body?.student_id || '');
  const id = clientId ? String(clientId) : `dbt_${randomUUID()}`;
  const data = {
    id,
    student_id: effectiveStudentId || '',
    student_user_id: req.user.id || '',
    student_name: student_name || studentName || req.user.name || 'Student',
    student_email: studentEmail || req.user.email || '',
    batch_id: batch_id || null,
    batchName: batchName || '',
    className: className || '',
    teacher_id: teacher_id || teacherId || null,
    title: finalTopic,
    topic: finalTopic,
    description: finalQuestion,
    question: finalQuestion,
    latex_formula: latex_formula || '',
    attachment_url: attachment_url || attachmentUrl || null,
    status: 'pending',
    answer: '',
    answered_by: null,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('doubts', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/doubts/:id/resolve
app.put('/api/doubts/:id/resolve', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { answer } = req.body;
  try {
    await updateDocById('doubts', req.params.id, {
      answer: answer || '',
      status: 'resolved',
      answered_by: req.user.id,
      resolved_at: new Date().toISOString()
    });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/notices (Authenticated and audience-scoped)
app.get('/api/notices', authenticateToken, async (req, res) => {
  try {
    let notices = await queryCollection('notices');
    if (isStudent(req)) {
      notices = notices.filter(n => !n.target_audience || n.target_audience === 'all' || n.target_audience === 'students' || n.targetAudience === 'all' || n.targetAudience === 'students');
    } else if (isParent(req)) {
      notices = notices.filter(n => !n.target_audience || n.target_audience === 'all' || n.target_audience === 'parents' || n.targetAudience === 'all' || n.targetAudience === 'parents');
    }
    return res.json(notices);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/notices
app.post('/api/notices', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { title, content, target_audience } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });

  const id = `notice_${randomUUID()}`;
  const data = {
    id,
    title,
    content,
    target_audience: target_audience || 'ALL',
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('notices', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/notices/:id
app.put('/api/notices/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('notices', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Notice not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to modify this notice' });
    }

    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    await updateDocById('notices', req.params.id, updates);
    const updated = await getDocById('notices', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/notices/:id
app.delete('/api/notices/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('notices', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Notice not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this notice' });
    }

    await deleteDocById('notices', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/notices/:id/read (Student marks notice as read)
app.post('/api/notices/:id/read', authenticateToken, async (req, res) => {
  try {
    const studentId = req.user.student_id || req.user.id;
    const notice = await getDocById('notices', req.params.id);
    if (!notice) return res.status(404).json({ error: 'Notice not found' });

    const readBy = Array.isArray(notice.readBy) ? notice.readBy : [];
    if (!readBy.includes(studentId)) {
      readBy.push(studentId);
      await updateDocById('notices', req.params.id, { readBy });
    }
    return res.json({ success: true, readBy });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/question-bank
app.get('/api/question-bank', async (req, res) => {
  try {
    const questions = await queryCollection('question_bank');
    return res.json(questions);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/question-bank
app.post('/api/question-bank', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const id = req.body.id || `qb_${randomUUID()}`;
  const data = {
    ...req.body,
    id,
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('question_bank', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/question-bank/:id
app.put('/api/question-bank/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const existing = await getDocById('question_bank', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Question not found' });
    if (!isAdmin(req) && existing.teacher_id && existing.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to modify this question' });
    }

    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    await updateDocById('question_bank', req.params.id, updates);
    const updated = await getDocById('question_bank', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/question-bank/:id
app.delete('/api/question-bank/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    await deleteDocById('question_bank', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/syllabus
app.get('/api/syllabus', async (req, res) => {
  try {
    const chapters = await queryCollection('syllabus_chapters');
    const topics = await queryCollection('syllabus_topics');

    const result = chapters.map(ch => ({
      ...ch,
      topics: topics.filter(t => t.chapter_id === ch.id)
    }));

    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/syllabus/chapters
app.post('/api/syllabus/chapters', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { name, classLevel, chapter_order, targetCompletionDate } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const id = req.body.id || `chap_${randomUUID()}`;
  const data = {
    id,
    name,
    classLevel: classLevel || '',
    chapter_order: Number(chapter_order) || 1,
    targetCompletionDate: targetCompletionDate || '',
    teacher_id: req.user.id,
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('syllabus_chapters', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/syllabus/chapters/:id
app.put('/api/syllabus/chapters/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    await updateDocById('syllabus_chapters', req.params.id, updates);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/syllabus/chapters/:id
app.delete('/api/syllabus/chapters/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    await deleteDocById('syllabus_chapters', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/syllabus/topics
app.post('/api/syllabus/topics', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { chapter_id, name, weightage, status } = req.body;
  if (!chapter_id || !name) return res.status(400).json({ error: 'chapter_id and name are required' });

  const id = req.body.id || `topic_${randomUUID()}`;
  const data = {
    id,
    chapter_id,
    name,
    weightage: Number(weightage) || 1,
    status: status || 'not-started',
    teacher_id: req.user.id
  };

  try {
    await setDocById('syllabus_topics', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/syllabus/topics/:id
app.put('/api/syllabus/topics/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { status, completedDate } = req.body;
  try {
    await updateDocById('syllabus_topics', req.params.id, {
      status,
      completedDate: completedDate || null
    });
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/syllabus/topics/:id
app.delete('/api/syllabus/topics/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    await deleteDocById('syllabus_topics', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/documents
app.get('/api/documents', async (req, res) => {
  try {
    let docs = await queryCollection('documents');
    if (req.user && isTeacher(req) && !isAdmin(req)) {
      docs = docs.filter(d => !d.teacher_id || d.teacher_id === req.user.id);
    }
    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/documents
app.post('/api/documents', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    const id = req.body.id || `doc_${randomUUID()}`;
    const data = {
      ...req.body,
      id,
      teacher_id: req.user.id,
      uploadedAt: req.body.uploadedAt || new Date().toISOString()
    };
    await setDocById('documents', id, data);
    return res.status(201).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/documents/:id
app.put('/api/documents/:id', authenticateToken, async (req, res) => {
  try {
    const existing = await getDocById('documents', req.params.id);
    if (!existing) return res.status(404).json({ error: 'Document not found' });

    // Allow viewCount increment for any authenticated user, other edits require teacher
    if (req.body.viewCount !== undefined && Object.keys(req.body).length === 1) {
      await updateDocById('documents', req.params.id, { viewCount: req.body.viewCount });
      return res.json({ success: true });
    }

    if (!isTeacher(req) && !isAdmin(req)) {
      return res.status(403).json({ error: 'Unauthorized to modify document' });
    }

    await updateDocById('documents', req.params.id, req.body);
    const updated = await getDocById('documents', req.params.id);
    return res.json(updated);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/documents/:id
app.delete('/api/documents/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    await deleteDocById('documents', req.params.id);
    return res.json({ success: true, id: req.params.id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/settings/:key
app.get('/api/settings/:key', async (req, res) => {
  try {
    const doc = await getDocById('settings', req.params.key);
    return res.json(doc || {});
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/settings/:key
app.post('/api/settings/:key', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  try {
    await setDocById('settings', req.params.key, req.body);
    return res.json({ success: true, key: req.params.key });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 9. JOIN REQUESTS (WITH STRICT PENDING ENFORCEMENT & FIRESTORE TRANSACTION)
// ==========================================

// GET /api/join-requests
app.get('/api/join-requests', authenticateToken, async (req, res) => {
  try {
    let requests = await queryCollection('join_requests');
    if (isTeacher(req)) {
      return res.json(requests);
    }

    const studentId = req.user.student_id;
    if (!studentId) return res.json([]);
    requests = requests.filter(r => r.student_id === studentId);
    return res.json(requests);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/join-requests
// SECURITY REQUIREMENT: Server ALWAYS assigns status: 'pending'.
// Rejects or overrides any client attempt to submit pre-approved or privileged statuses.
app.post('/api/join-requests', authenticateToken, async (req, res) => {
  const studentName = req.body.studentName || req.body.student_name || req.user.name;
  const phone = req.body.phone || '';
  const batchId = req.body.batchId || req.body.batch_id || 'general';
  const inviteCode = req.body.inviteCode || req.body.invite_code || '';
  const effectiveStudentId = req.body.studentId || req.body.student_id || req.user.student_id || req.user.id;

  const reqId = req.body.id || `req_${randomUUID()}`;
  const newRequest = {
    id: reqId,
    student_id: effectiveStudentId,
    student_name: studentName || 'Student',
    phone: phone || '',
    batch_id: batchId,
    invite_code: inviteCode || '',
    status: 'pending', // Strictly forced to pending by server
    created_at: new Date().toISOString()
  };

  try {
    await setDocById('join_requests', reqId, newRequest);
    return res.json({ success: true, id: reqId, request: newRequest });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/join-requests/:id (Transactional approval preventing concurrency and duplicate student creation)
app.put('/api/join-requests/:id', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be approved or rejected.' });
  }

  try {
    const result = await approveJoinRequestTransaction(req.params.id, req.user, status);
    return res.json(result);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('Join request transaction error:', err);
    return res.status(500).json({ error: 'Server error processing join request approval' });
  }
});

// ==========================================
// 10. FILE UPLOAD ENDPOINTS (PROTECTED & VALIDATED)
// ==========================================

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_UPLOAD_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);

function detectFileSignatureType(fileData) {
  const commaIdx = fileData.indexOf(',');
  const base64Body = (commaIdx >= 0 ? fileData.slice(commaIdx + 1) : fileData).trim();
  if (!base64Body) return null;

  let header;
  try {
    // Only decode the first 24 base64 chars (18 bytes) — zero full-buffer memory allocation!
    header = Buffer.from(base64Body.slice(0, 24), 'base64');
  } catch {
    return null;
  }
  if (header.length < 4) return null;

  // PDF: %PDF- (0x25 0x50 0x44 0x46 0x2D)
  if (header.length >= 5 && header[0] === 0x25 && header[1] === 0x50 && header[2] === 0x44 && header[3] === 0x46 && header[4] === 0x2d) {
    return 'pdf';
  }
  // JPEG: FF D8 FF
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return 'jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    header.length >= 8 &&
    header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47 &&
    header[4] === 0x0d && header[5] === 0x0a && header[6] === 0x1a && header[7] === 0x0a
  ) {
    return 'png';
  }
  // WEBP: RIFF....WEBP
  if (
    header.length >= 12 &&
    header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
    header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

function validateUploadPayload(fileName, mimeType, fileData) {
  if (!fileData || typeof fileData !== 'string') {
    return { valid: false, status: 400, error: 'fileData is required.' };
  }
  const commaIdx = fileData.indexOf(',');
  const base64Body = (commaIdx >= 0 ? fileData.slice(commaIdx + 1) : fileData).trim();
  if (base64Body.length > MAX_UPLOAD_BASE64_LENGTH) {
    return { valid: false, status: 413, error: 'File is too large. Maximum allowed upload size is 7 MB.' };
  }
  // Estimate exact decoded byte length accounting for base64 padding
  const padding = base64Body.endsWith('==') ? 2 : base64Body.endsWith('=') ? 1 : 0;
  const decodedBytes = Math.floor((base64Body.length * 3) / 4) - padding;
  if (decodedBytes > MAX_UPLOAD_BINARY_BYTES) {
    return { valid: false, status: 413, error: 'File exceeds the 7 MB maximum decoded size limit.' };
  }
  const safeName = String(fileName || '').toLowerCase();
  const ext = safeName.includes('.') ? safeName.slice(safeName.lastIndexOf('.')) : '';
  if (ext && !ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
    return { valid: false, status: 400, error: `Unsupported file extension (${ext}). Allowed: PDF, JPG, PNG, WEBP.` };
  }
  const normalizedMime = String(mimeType || '').toLowerCase().split(';')[0].trim();
  if (normalizedMime && !ALLOWED_UPLOAD_MIME_TYPES.has(normalizedMime)) {
    return { valid: false, status: 400, error: `Unsupported file type (${normalizedMime}). Allowed: PDF, JPG, PNG, WEBP.` };
  }
  // Validate real file signature (magic bytes) — do not trust extension or MIME alone
  const detectedType = detectFileSignatureType(fileData);
  if (!detectedType) {
    return { valid: false, status: 400, error: 'Invalid or unsupported file signature. Allowed: PDF, JPEG, PNG, WEBP.' };
  }
  const extMismatch =
    (ext === '.pdf' && detectedType !== 'pdf') ||
    ((ext === '.jpg' || ext === '.jpeg') && detectedType !== 'jpeg') ||
    (ext === '.png' && detectedType !== 'png') ||
    (ext === '.webp' && detectedType !== 'webp');
  if (extMismatch) {
    return { valid: false, status: 400, error: `File content (${detectedType}) does not match extension (${ext}).` };
  }
  return { valid: true, detectedType, decodedBytes };
}

// POST /api/homework/upload-submission
app.post('/api/homework/upload-submission', authenticateToken, authorizeRole('STUDENT', 'TEACHER', 'ADMIN'), uploadJsonParser, async (req, res) => {
  try {
    const {
      assignmentCode = 'HW',
      assignmentTitle = 'Homework',
      studentId: bodyStudentId,
      studentName = 'Student',
      rollNumber = '',
      fileName = 'submission.pdf',
      fileData,
      mimeType,
    } = req.body;

    // Enforce strict student resource ownership from authenticated JWT (never trust req.body)
    const authStudentId = String(req.user.student_id || req.user.id);
    if (isStudent(req)) {
      if (bodyStudentId && String(bodyStudentId).trim() !== authStudentId) {
        return res.status(403).json({ error: 'Forbidden: you can only upload submissions for your own student account.' });
      }
    }

    const validation = validateUploadPayload(fileName, mimeType || 'application/pdf', fileData);
    if (!validation.valid) {
      return res.status(validation.status).json({ error: validation.error });
    }

    const safeCode = (assignmentCode || 'HW').replace(/[^a-zA-Z0-9_-]/g, '_');
    const ownerFolderId = isStudent(req)
      ? authStudentId.replace(/[^a-zA-Z0-9_-]/g, '_')
      : String(studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeStudent = isStudent(req)
      ? String(req.user.name || authStudentId).replace(/[^a-zA-Z0-9_-]/g, '_')
      : String(studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeRoll = rollNumber ? `_Roll${String(rollNumber).replace(/[^a-zA-Z0-9_-]/g, '')}` : '';
    const folderDir = path.join(__dirname, 'uploads', 'homework', safeCode, `${ownerFolderId}${safeRoll}`);

    const result = await saveStudentSubmissionFile({
      folderDir,
      fileName,
      fileData,
      mimeType: mimeType || 'application/pdf',
      assignmentCode: safeCode,
      assignmentTitle,
      studentName: safeStudent,
      rollNumber: String(rollNumber || ''),
    });

    return res.json({
      success: true,
      fileUrl: result.localUrl,
      googleDriveUrl: result.googleDriveUrl,
      fileId: result.googleDriveFileId,
      path: result.localPath,
    });
  } catch (err) {
    console.error('Homework upload error:', err);
    return res.status(500).json({ error: 'Failed to process homework submission upload' });
  }
});

// POST /api/documents/upload-material
app.post('/api/documents/upload-material', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), uploadJsonParser, async (req, res) => {
  try {
    const {
      title = 'Study Material',
      classLevel = 'All',
      category = 'notes',
      fileName = 'document.pdf',
      fileData,
      mimeType,
      tags = [],
      description = '',
    } = req.body;

    const validation = validateUploadPayload(fileName, mimeType || 'application/pdf', fileData);
    if (!validation.valid) {
      return res.status(validation.status).json({ error: validation.error });
    }

    const safeClass = (classLevel || 'All').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeCategory = (category || 'notes').replace(/[^a-zA-Z0-9_-]/g, '_');
    const folderDir = path.join(__dirname, 'uploads', 'materials', safeClass, safeCategory);

    const result = await saveStudyMaterialFile({
      folderDir,
      fileName,
      fileData,
      mimeType: mimeType || 'application/pdf',
      title,
      classLevel: safeClass,
      category: safeCategory,
    });

    const docId = `doc_${randomUUID()}`;
    const docData = {
      id: docId,
      title,
      type: mimeType?.includes('pdf') ? 'pdf' : 'document',
      classLevel,
      category,
      url: result.localUrl,
      googleDriveUrl: result.googleDriveUrl,
      fileSize: result.fileSize ? `${(result.fileSize / 1024).toFixed(1)} KB` : '1.0 MB',
      description,
      tags: Array.isArray(tags) ? tags : [],
      uploadedAt: new Date().toISOString(),
      teacher_id: req.user.id
    };

    await setDocById('documents', docId, docData);

    return res.status(201).json({
      success: true,
      document: docData
    });
  } catch (err) {
    console.error('Material upload error:', err);
    return res.status(500).json({ error: 'Failed to process study material upload' });
  }
});

// POST /api/exams/upload-paper
app.post('/api/exams/upload-paper', authenticateToken, authorizeRole('TEACHER', 'ADMIN'), uploadJsonParser, async (req, res) => {
  try {
    const {
      examTitle = 'Exam Paper',
      batchName = 'General',
      fileName = 'exam_paper.pdf',
      fileData,
      mimeType,
    } = req.body;

    const validation = validateUploadPayload(fileName, mimeType || 'application/pdf', fileData);
    if (!validation.valid) {
      return res.status(validation.status).json({ error: validation.error });
    }

    const safeBatch = (batchName || 'General').replace(/[^a-zA-Z0-9_-]/g, '_');
    const folderDir = path.join(__dirname, 'uploads', 'exams', safeBatch);

    const result = await saveExamPaperFile({
      folderDir,
      fileName,
      fileData,
      mimeType: mimeType || 'application/pdf',
      examTitle,
      batchName: safeBatch,
    });

    return res.status(201).json({
      success: true,
      fileUrl: result.localUrl,
      googleDriveUrl: result.googleDriveUrl,
      fileId: result.googleDriveFileId,
    });
  } catch (err) {
    console.error('Exam paper upload error:', err);
    return res.status(500).json({ error: 'Failed to process exam paper upload' });
  }
});

// POST /api/doubts/upload-attachment
app.post('/api/doubts/upload-attachment', authenticateToken, authorizeRole('STUDENT', 'TEACHER', 'ADMIN'), uploadJsonParser, async (req, res) => {
  try {
    const {
      studentId: bodyStudentId,
      studentName = 'Student',
      doubtTitle = 'Doubt Attachment',
      fileName = 'doubt_attachment.png',
      fileData,
      mimeType,
    } = req.body;

    // Enforce strict student resource ownership from authenticated JWT
    const authStudentId = String(req.user.student_id || req.user.id);
    if (isStudent(req) && bodyStudentId && String(bodyStudentId).trim() !== authStudentId) {
      return res.status(403).json({ error: 'Forbidden: you can only upload attachments for your own student account.' });
    }

    const validation = validateUploadPayload(fileName, mimeType || 'image/png', fileData);
    if (!validation.valid) {
      return res.status(validation.status).json({ error: validation.error });
    }

    const safeStudent = isStudent(req)
      ? authStudentId.replace(/[^a-zA-Z0-9_-]/g, '_')
      : String(studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    const folderDir = path.join(__dirname, 'uploads', 'doubts', safeStudent);

    const result = await saveDoubtAttachmentFile({
      folderDir,
      fileName,
      fileData,
      mimeType: mimeType || 'image/png',
      studentName: safeStudent,
      doubtTitle,
    });

    return res.status(201).json({
      success: true,
      fileUrl: result.localUrl,
      googleDriveUrl: result.googleDriveUrl,
      fileId: result.googleDriveFileId,
    });
  } catch (err) {
    console.error('Doubt attachment upload error:', err);
    return res.status(500).json({ error: 'Failed to process doubt attachment upload' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    database: 'Cloud Firestore',
    timestamp: new Date().toISOString()
  });
});

// Start Express Server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Mathematics Excellence Server running on port ${PORT} (Cloud Firestore Backend)`);
});

export default app;
