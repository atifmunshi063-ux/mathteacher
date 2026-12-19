/**
 * Automated Multi-Layer Anti-Abuse & Security Verification Suite
 * Tests:
 * 1. Multi-Honeypot Trap Detection (website, company_url, honeypot) -> 403
 * 2. Rapid Automated Form Timing Detection (<1200ms) -> 403
 * 3. Suspicious Scanner User-Agent & Payload Detection -> 403
 * 4. Account & IP-based Failed Login Tracking & Temporary Lockout (5 attempts -> 429 + Retry-After)
 * 5. Anti-Account Enumeration Timing Defense (uniform errors and bcrypt execution)
 * 6. Registration Abuse & Rate Limiting Defense
 * 7. JWT Security: Query Parameter Token Rejection (Requirement 6)
 * 8. JWT Security: Signature, Issuer, Audience & Role Validation
 * 9. OWASP HTTP Security Headers Verification
 */

import http from 'http';
import jwt from 'jsonwebtoken';
import { spawn } from 'child_process';
import dotenv from 'dotenv';
dotenv.config();

const PORT = 3001;
const HOST = '127.0.0.1';
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-test-secret-minimum-32-chars';
let spawnedServer = null;

async function ensureServerRunning() {
  const isUp = await new Promise((resolve) => {
    const req = http.get(`http://${HOST}:${PORT}/api/health`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });

  if (!isUp) {
    console.log('⚡ Starting Express test server on port 3001...');
    spawnedServer = spawn('node', ['server/index.js'], {
      cwd: process.cwd(),
      stdio: 'pipe',
      env: { ...process.env, PORT: '3001' },
    });
    // Wait until port is ready
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const healthy = await new Promise((resolve) => {
        const req = http.get(`http://${HOST}:${PORT}/api/health`, (res) => {
          resolve(res.statusCode === 200);
        });
        req.on('error', () => resolve(false));
      });
      if (healthy) {
        console.log('✅ Server online and responding to /api/health');
        break;
      }
    }
  }
}

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const reqHeaders = {
      'Content-Type': 'application/json',
      'X-Test-IP': '198.51.100.99', // Default isolated test IP
      ...headers,
    };
    if (payload) {
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      {
        host: HOST,
        port: PORT,
        path: `/api${path}`,
        method,
        headers: reqHeaders,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode, data: parsed, headers: res.headers });
          } catch {
            resolve({ status: res.statusCode, data, headers: res.headers });
          }
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  await ensureServerRunning();
  console.log('======================================================');
  console.log('🛡️ RUNNING MULTI-LAYER SERVER-SIDE ANTI-ABUSE TEST SUITE');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, desc) {
    if (condition) {
      console.log(`  ✅ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${desc}`);
      failed++;
    }
  }

  // --- 1. Honeypot Bot Trap Tests ---
  console.log('[TEST GROUP 1] Multi-Honeypot Field Traps');
  
  const hp1 = await request('POST', '/auth/login', {
    email: 'demostudent@gmail.com',
    password: 'Student@MEC2026!',
    website: 'https://spam-bot.xyz',
  }, { 'X-Test-IP': '198.51.100.1' });
  assert(hp1.status === 403, 'POST /api/auth/login with website honeypot is blocked with 403');

  const hp2 = await request('POST', '/auth/login', {
    email: 'demostudent@gmail.com',
    password: 'Student@MEC2026!',
    company_url: 'https://evil-corp.xyz',
  }, { 'X-Test-IP': '198.51.100.2' });
  assert(hp2.status === 403, 'POST /api/auth/login with company_url honeypot is blocked with 403');

  const hpParent = await request('POST', '/auth/parent-login', {
    studentIdentifier: 'Souvik Mukherjee',
    parentPinOrPhone: '3456',
    honeypot: 'bot-fill-value',
  }, { 'X-Test-IP': '198.51.100.3' });
  assert(hpParent.status === 403, 'POST /api/auth/parent-login with honeypot is blocked with 403');

  // --- 2. Minimum Form Submission Timing Defense ---
  console.log('\n[TEST GROUP 2] Minimum Form Submission Timing Defense');

  // Form submitted with timestamp 100ms ago (< 1200ms threshold)
  const fastSubmission = await request('POST', '/auth/login', {
    email: 'demostudent@gmail.com',
    password: 'Student@MEC2026!',
    _formStartTime: Date.now() - 100, // Submitted in 100ms
  }, { 'X-Test-IP': '198.51.100.10' });
  assert(fastSubmission.status === 403, 'Submissions completed in < 1200ms are blocked as automated bots (403)');
  assert(fastSubmission.data?.error?.includes('suspiciously fast'), 'Returns form completed suspiciously fast error');

  // Legitimate duration (e.g. 2500ms) succeeds past bot filter
  const normalSubmission = await request('POST', '/auth/login', {
    email: 'nonexistent-check@mec.edu',
    password: 'WrongPassword!',
    _formStartTime: Date.now() - 2500,
  }, { 'X-Test-IP': '198.51.100.11' });
  assert(normalSubmission.status === 401, 'Submissions with legitimate duration pass bot filter to auth check (401)');

  // --- 3. Suspicious Request Pattern & Malicious Payload Detection ---
  console.log('\n[TEST GROUP 3] Suspicious Request Pattern & Payload Detection');

  // Directory traversal attempt in body
  const traversalAttempt = await request('POST', '/auth/login', {
    email: '../../etc/passwd',
    password: 'Password123!',
  }, { 'X-Test-IP': '198.51.100.20' });
  assert(traversalAttempt.status === 403, 'Path traversal payload in login body is blocked with 403');

  // Script injection attempt in body
  const scriptAttempt = await request('POST', '/auth/login', {
    email: '<script>alert(1)</script>@test.com',
    password: 'Password123!',
  }, { 'X-Test-IP': '198.51.100.21' });
  assert(scriptAttempt.status === 403, 'Script tag payload in login body is blocked with 403');

  // --- 4. Anti-Account Enumeration & Timing-Safe Error Consistency ---
  console.log('\n[TEST GROUP 4] Anti-Account Enumeration Defenses');

  const nonExistentUserRes = await request('POST', '/auth/login', {
    email: 'this-user-does-not-exist-9999@domain.org',
    password: 'WrongPassword123!',
    _formStartTime: Date.now() - 2000,
  }, { 'X-Test-IP': '198.51.100.30' });

  const existingUserRes = await request('POST', '/auth/login', {
    email: 'demostudent@gmail.com',
    password: 'CompletelyWrongPassword!',
    _formStartTime: Date.now() - 2000,
  }, { 'X-Test-IP': '198.51.100.31' });

  assert(nonExistentUserRes.status === 401 && existingUserRes.status === 401, 'Both non-existent and existing accounts return 401');
  assert(
    nonExistentUserRes.data?.error === existingUserRes.data?.error,
    `Error messages are identical to prevent enumeration ("${nonExistentUserRes.data?.error}")`
  );

  // --- 5. Failed-Login Tracking, Exponential Backoff & Temporary Lockout ---
  console.log('\n[TEST GROUP 5] Failed-Login Tracking & Temporary Account Lockout');

  const targetAccount = `test-target-${Date.now()}@target.com`;
  const attackerIp = '198.51.100.50';

  console.log('  ⚡ Sending 5 consecutive bad credential attempts to trigger lockout...');
  for (let i = 1; i <= 5; i++) {
    await request('POST', '/auth/login', {
      email: targetAccount,
      password: `WrongAttempt${i}!`,
      _formStartTime: Date.now() - 2000,
    }, { 'X-Test-IP': attackerIp });
  }

  // 6th attempt should hit temporary lockout
  const lockedRes = await request('POST', '/auth/login', {
    email: targetAccount,
    password: 'AnyPassword!',
    _formStartTime: Date.now() - 2000,
  }, { 'X-Test-IP': attackerIp });

  assert(lockedRes.status === 429, 'Account / IP enters temporary lockout after 5 consecutive failures (429)');
  assert(Boolean(lockedRes.headers['retry-after']), 'Lockout response includes HTTP standard Retry-After header');
  assert(lockedRes.data?.error?.includes('locked') || lockedRes.data?.error?.includes('Too many failed'), 'Lockout error message returned');

  // --- 6. Registration Rate Limiting & Input Validation ---
  console.log('\n[TEST GROUP 6] Registration Protection & Input Sanitization');

  // Invalid email format
  const badEmailReg = await request('POST', '/auth/register', {
    name: 'Test Student',
    email: 'not-a-valid-email',
    password: 'SecurePassword123!',
    _formStartTime: Date.now() - 2000,
  }, { 'X-Test-IP': '198.51.100.60' });
  assert(badEmailReg.status === 400, 'Invalid email format rejected with 400');

  // Registration honeypot trap
  const hpReg = await request('POST', '/auth/register', {
    name: 'Spam Bot',
    email: 'spambot@example.com',
    password: 'SecurePassword123!',
    website: 'https://spam-link.ru',
  }, { 'X-Test-IP': '198.51.100.61' });
  assert(hpReg.status === 403, 'Registration honeypot trapped and blocked with 403');

  // --- 7. JWT Security: URL Query Parameter Token Rejection ---
  console.log('\n[TEST GROUP 7] JWT Security: URL Query Parameter Token Rejection (Requirement 6)');

  // Generate valid test JWT
  const validToken = jwt.sign(
    { id: 'test_user_id', email: 'test@mec.edu', role: 'STUDENT', status: 'active' },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h', issuer: 'mathteacher-api', audience: 'mathteacher-app' }
  );

  // Attempt authentication via URL query parameter (?token=...)
  const queryParamTokenRes = await request('GET', `/auth/me?token=${validToken}`, null, {
    // No Authorization header provided
  });
  assert(
    queryParamTokenRes.status === 401,
    'Access token in URL query parameter is strictly rejected with 401 (Authorization: Bearer header required)'
  );

  // Authentication with Bearer header succeeds
  const bearerTokenRes = await request('GET', '/auth/me', null, {
    Authorization: `Bearer ${validToken}`,
  });
  assert(
    bearerTokenRes.status === 200,
    'Authentication with Authorization: Bearer header succeeds (200)'
  );

  // --- 8. JWT Security: Forged & Invalid Role Claims ---
  console.log('\n[TEST GROUP 8] JWT Security: Signature & Role Validation');

  // Forged token signed with wrong secret
  const forgedToken = jwt.sign(
    { id: 'attacker', role: 'ADMIN' },
    'wrong-malicious-secret',
    { algorithm: 'HS256', issuer: 'mathteacher-api', audience: 'mathteacher-app' }
  );
  const forgedRes = await request('GET', '/auth/me', null, {
    Authorization: `Bearer ${forgedToken}`,
  });
  assert(forgedRes.status === 403 || forgedRes.status === 401, 'Forged JWT with wrong secret rejected');

  // Token with invalid/arbitrary role (e.g. SUPERUSER)
  const invalidRoleToken = jwt.sign(
    { id: 'attacker', role: 'SUPERUSER', status: 'active' },
    JWT_SECRET,
    { algorithm: 'HS256', issuer: 'mathteacher-api', audience: 'mathteacher-app' }
  );
  const invalidRoleRes = await request('GET', '/auth/me', null, {
    Authorization: `Bearer ${invalidRoleToken}`,
  });
  assert(invalidRoleRes.status === 403 || invalidRoleRes.status === 401, 'Token with invalid role claim rejected');

  // --- 9. OWASP HTTP Security Headers ---
  console.log('\n[TEST GROUP 9] OWASP HTTP Security Headers');

  const healthRes = await request('GET', '/health');
  assert(healthRes.headers['x-content-type-options'] === 'nosniff', 'X-Content-Type-Options: nosniff header present');
  assert(healthRes.headers['x-frame-options'] === 'DENY', 'X-Frame-Options: DENY header present');
  assert(healthRes.headers['referrer-policy'] === 'strict-origin-when-cross-origin', 'Referrer-Policy header present');
  assert(!healthRes.headers['x-powered-by'], 'X-Powered-By header is stripped');

  console.log('\n======================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('======================================================');

  if (spawnedServer) {
    spawnedServer.kill();
  }

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  if (spawnedServer) {
    spawnedServer.kill();
  }
  console.error('Test execution error:', err);
  process.exit(1);
});
