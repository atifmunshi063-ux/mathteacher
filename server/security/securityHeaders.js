/**
 * HTTP Security Headers Middleware
 * Implements defense-in-depth headers aligned with OWASP recommendations
 */

export function securityHeadersMiddleware(req, res, next) {
  // Prevent MIME-type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Prevent clickjacking by denying iframe embedding
  res.setHeader('X-Frame-Options', 'DENY');

  // Disable legacy buggy XSS auditor in modern browsers
  res.setHeader('X-XSS-Protection', '0');

  // Enforce HTTPS HSTS when in production or HTTPS connection
  if (process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  // Restrict referrer information leaked on cross-origin requests
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Support Google OAuth popup flow while isolating context
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  // Restrict browser features and APIs
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

  // Hide server fingerprint
  res.removeHeader('X-Powered-By');

  next();
}
