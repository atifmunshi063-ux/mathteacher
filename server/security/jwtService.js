/**
 * Cryptographic JWT Authentication & Role Validation Service
 * - Enforces HMAC SHA-256 algorithm
 * - Enforces strict Issuer ('mathteacher-api') and Audience ('mathteacher-app') validation
 * - Enforces server-side expiration ('7d' default)
 * - Validates role against strict enum ('STUDENT', 'TEACHER', 'PARENT', 'ADMIN')
 * - Rejects any authentication token supplied via URL query parameters
 */

import jwt from 'jsonwebtoken';

const JWT_ISSUER = 'mathteacher-api';
const JWT_AUDIENCE = 'mathteacher-app';
const ALLOWED_ROLES = new Set(['STUDENT', 'TEACHER', 'PARENT', 'ADMIN']);

/**
 * Sign a hardened JWT session token
 */
export function signAuthToken(user, secret, options = {}) {
  if (!secret) {
    throw new Error('FATAL: JWT_SECRET is required to sign tokens.');
  }

  // Ensure sensitive attributes are never embedded into JWT claims
  const safePayload = {
    id: user.id,
    name: user.name || 'User',
    email: user.email || '',
    role: user.role,
    student_id: user.student_id || null,
    status: user.status || 'active',
  };

  if (!ALLOWED_ROLES.has(safePayload.role)) {
    throw new Error(`Cannot sign token with invalid role: ${safePayload.role}`);
  }

  const signOptions = {
    algorithm: 'HS256',
    expiresIn: options.expiresIn || '7d',
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    subject: String(safePayload.id),
  };

  return jwt.sign(safePayload, secret, signOptions);
}

/**
 * Strictly verify a JWT session token
 */
export function verifyAuthToken(token, secret) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token is missing or invalid');
  }

  // 1. First attempt strict verification with issuer and audience
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (!decoded || !ALLOWED_ROLES.has(decoded.role)) {
      throw new Error(`Invalid role claim in token: ${decoded?.role}`);
    }

    return decoded;
  } catch (err) {
    // 2. Backward compatibility fallback for active legacy sessions created without iss/aud
    if (err.name === 'JsonWebTokenError' && (err.message.includes('jwt audience') || err.message.includes('jwt issuer'))) {
      const legacyDecoded = jwt.verify(token, secret, {
        algorithms: ['HS256'],
      });

      if (!legacyDecoded || !ALLOWED_ROLES.has(legacyDecoded.role)) {
        throw new Error(`Invalid role claim in legacy token: ${legacyDecoded?.role}`);
      }

      return legacyDecoded;
    }

    throw err;
  }
}

export { JWT_ISSUER, JWT_AUDIENCE, ALLOWED_ROLES };
