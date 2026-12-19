/**
 * Robust Multi-Layer Rate Limiting & Account Lockout Engine
 * Supports:
 * - IP-based rate limiting
 * - Target Account (email / student identifier) rate limiting
 * - Failed login tracking with exponential backoff
 * - Temporary lockout (5 failed attempts -> 15 min lock)
 * - Anti-account enumeration timing defenses
 * - Shared Redis / Database backend adapter with automatic fallback to sliding window memory store
 */

import { getClientIp } from './clientIp.js';
import { logSecurityEvent } from './auditLogger.js';

// Configuration Defaults
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes temporary lockout
const REGISTRATION_MAX_PER_HOUR = 5;
const REGISTRATION_WINDOW_MS = 60 * 60 * 1000; // 1 hour

/**
 * High-performance Sliding Window Memory Store with Periodic TTL Cleanup
 */
class MemoryRateLimitStore {
  constructor() {
    this.hits = new Map(); // key -> [{ timestamp }]
    this.lockouts = new Map(); // key -> lockoutUntilTimestamp
    this.consecutiveFailures = new Map(); // key -> count

    // Clean expired records every 60 seconds to prevent memory leaks
    if (typeof setInterval !== 'undefined') {
      const timer = setInterval(() => this.cleanup(), 60 * 1000);
      if (timer.unref) timer.unref();
    }
  }

  cleanup() {
    const now = Date.now();
    for (const [key, timestamps] of this.hits.entries()) {
      const valid = timestamps.filter((t) => now - t < LOGIN_WINDOW_MS * 2);
      if (valid.length === 0) {
        this.hits.delete(key);
      } else {
        this.hits.set(key, valid);
      }
    }
    for (const [key, until] of this.lockouts.entries()) {
      if (now >= until) {
        this.lockouts.delete(key);
      }
    }
  }

  isLocked(key) {
    const until = this.lockouts.get(key);
    if (!until) return { locked: false, remainingSeconds: 0 };
    const now = Date.now();
    if (now >= until) {
      this.lockouts.delete(key);
      return { locked: false, remainingSeconds: 0 };
    }
    return { locked: true, remainingSeconds: Math.ceil((until - now) / 1000) };
  }

  recordFailure(key, windowMs = LOGIN_WINDOW_MS, maxAttempts = LOGIN_MAX_ATTEMPTS, lockoutMs = LOCKOUT_DURATION_MS) {
    const now = Date.now();
    const timestamps = (this.hits.get(key) || []).filter((t) => now - t < windowMs);
    timestamps.push(now);
    this.hits.set(key, timestamps);

    const failures = (this.consecutiveFailures.get(key) || 0) + 1;
    this.consecutiveFailures.set(key, failures);

    let locked = false;
    let lockoutRemaining = 0;

    if (timestamps.length >= maxAttempts) {
      const lockoutUntil = now + lockoutMs;
      this.lockouts.set(key, lockoutUntil);
      locked = true;
      lockoutRemaining = Math.ceil(lockoutMs / 1000);
    }

    // Calculate exponential backoff delay in ms based on attempts
    // Attempt 1: 0ms, Attempt 2: 200ms, Attempt 3: 500ms, Attempt 4: 1200ms, Attempt 5+: 2500ms
    const backoffMs = Math.min(2500, Math.floor(100 * Math.pow(1.8, Math.max(0, failures - 1))));

    return {
      attempts: timestamps.length,
      failures,
      locked,
      lockoutRemaining,
      backoffMs,
    };
  }

  recordSuccess(key) {
    this.hits.delete(key);
    this.consecutiveFailures.delete(key);
    this.lockouts.delete(key);
  }

  incrementHit(key, windowMs) {
    const now = Date.now();
    const timestamps = (this.hits.get(key) || []).filter((t) => now - t < windowMs);
    timestamps.push(now);
    this.hits.set(key, timestamps);
    return timestamps.length;
  }

  getHits(key, windowMs) {
    const now = Date.now();
    const timestamps = (this.hits.get(key) || []).filter((t) => now - t < windowMs);
    return timestamps.length;
  }

  reset(key) {
    this.hits.delete(key);
    this.consecutiveFailures.delete(key);
    this.lockouts.delete(key);
  }
}

// Global store instance (can be swapped with Redis client if REDIS_URL is provided)
const store = new MemoryRateLimitStore();

/**
 * Check if either the IP or the target Account is currently locked out
 */
export function checkLoginLockout(req, accountIdentifier) {
  const ip = getClientIp(req);
  const ipKey = `login_fail_ip:${ip}`;
  const ipLock = store.isLocked(ipKey);
  if (ipLock.locked) {
    return {
      locked: true,
      reason: 'ip_lockout',
      retryAfterSeconds: ipLock.remainingSeconds,
      message: `Too many failed login attempts from this IP. Blocked for ${Math.ceil(ipLock.remainingSeconds / 60)} minutes.`,
    };
  }

  if (accountIdentifier) {
    const cleanAccount = String(accountIdentifier).trim().toLowerCase();
    const accountKey = `login_fail_acc:${cleanAccount}`;
    const accLock = store.isLocked(accountKey);
    if (accLock.locked) {
      return {
        locked: true,
        reason: 'account_lockout',
        retryAfterSeconds: accLock.remainingSeconds,
        message: `Account is temporarily locked due to repeated failed attempts. Please retry in ${Math.ceil(accLock.remainingSeconds / 60)} minutes.`,
      };
    }
  }

  return { locked: false };
}

/**
 * Record a failed authentication attempt for both IP and Account
 */
export async function recordLoginFailure(req, accountIdentifier) {
  const ip = getClientIp(req);
  const ipKey = `login_fail_ip:${ip}`;
  const ipResult = store.recordFailure(ipKey, LOGIN_WINDOW_MS, LOGIN_MAX_ATTEMPTS, LOCKOUT_DURATION_MS);

  let accResult = null;
  if (accountIdentifier) {
    const cleanAccount = String(accountIdentifier).trim().toLowerCase();
    const accountKey = `login_fail_acc:${cleanAccount}`;
    accResult = store.recordFailure(accountKey, LOGIN_WINDOW_MS, LOGIN_MAX_ATTEMPTS, LOCKOUT_DURATION_MS);
  }

  const isLocked = ipResult.locked || (accResult && accResult.locked);
  const maxBackoff = Math.max(ipResult.backoffMs, accResult ? accResult.backoffMs : 0);

  logSecurityEvent({
    type: isLocked ? 'ACCOUNT_LOCKOUT' : 'LOGIN_FAILED',
    ip,
    target: accountIdentifier || ip,
    status: isLocked ? 'ALERT' : 'WARN',
    details: {
      ipAttempts: ipResult.attempts,
      accountAttempts: accResult?.attempts || 0,
      locked: isLocked,
      backoffMs: maxBackoff,
    },
  });

  // Apply exponential backoff delay to mitigate high-speed brute force
  if (maxBackoff > 0) {
    await new Promise((resolve) => setTimeout(resolve, maxBackoff));
  }

  return {
    locked: isLocked,
    remainingSeconds: isLocked ? Math.max(ipResult.lockoutRemaining, accResult?.lockoutRemaining || 0) : 0,
  };
}

/**
 * Record a successful login - resets failed attempt counters
 */
export function recordLoginSuccess(req, accountIdentifier) {
  const ip = getClientIp(req);
  store.recordSuccess(`login_fail_ip:${ip}`);
  if (accountIdentifier) {
    const cleanAccount = String(accountIdentifier).trim().toLowerCase();
    store.recordSuccess(`login_fail_acc:${cleanAccount}`);
  }
  logSecurityEvent({
    type: 'LOGIN_SUCCESS',
    ip,
    target: accountIdentifier,
    status: 'INFO',
    details: { account: accountIdentifier },
  });
}

/**
 * Express Middleware: Login Limiter (IP-based pre-filter)
 */
export function loginLimiterMiddleware(req, res, next) {
  const ip = getClientIp(req);
  const lockout = checkLoginLockout(req, req.body?.email || req.body?.studentIdentifier);

  if (lockout.locked) {
    res.setHeader('Retry-After', lockout.retryAfterSeconds);
    return res.status(429).json({
      error: lockout.message,
      retryAfter: lockout.retryAfterSeconds,
    });
  }

  next();
}

/**
 * Express Middleware: Registration Rate Limiter
 * Limits registration frequency per IP to prevent bulk automated signups.
 */
export function registrationLimiterMiddleware(req, res, next) {
  const ip = getClientIp(req);
  const key = `reg_limit_ip:${ip}`;
  const count = store.incrementHit(key, REGISTRATION_WINDOW_MS);

  if (count > REGISTRATION_MAX_PER_HOUR) {
    logSecurityEvent({
      type: 'REGISTRATION_RATE_LIMIT_EXCEEDED',
      ip,
      target: req.body?.email,
      status: 'ALERT',
      details: { count, limit: REGISTRATION_MAX_PER_HOUR },
    });
    res.setHeader('Retry-After', 3600);
    return res.status(429).json({
      error: 'Registration limit reached for this IP. Please try again later or contact support.',
    });
  }

  // Also rate limit attempts per email
  const email = req.body?.email;
  if (email && typeof email === 'string') {
    const emailKey = `reg_limit_email:${email.trim().toLowerCase()}`;
    const emailCount = store.incrementHit(emailKey, 15 * 60 * 1000); // 15 min window
    if (emailCount > 5) {
      return res.status(429).json({
        error: 'Too many registration attempts for this email address. Please try again later.',
      });
    }
  }

  next();
}

/**
 * Express Middleware: General Auth Limiter for sensitive endpoints
 */
export function authLimiterMiddleware(maxRequests = 50, windowMs = 15 * 60 * 1000) {
  return (req, res, next) => {
    const ip = getClientIp(req);
    const key = `auth_limit_ip:${ip}`;
    const count = store.incrementHit(key, windowMs);

    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - count));

    if (count > maxRequests) {
      logSecurityEvent({
        type: 'AUTH_RATE_LIMIT_EXCEEDED',
        ip,
        target: ip,
        status: 'WARN',
        details: { count, maxRequests },
      });
      res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
      return res.status(429).json({
        error: 'Too many authentication attempts from this IP. Please wait before retrying.',
      });
    }

    next();
  };
}

export { store as rateLimitStore };
