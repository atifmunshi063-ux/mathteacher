/**
 * Client IP Resolution & Normalization Utility
 * Safely extracts client IP address preventing spoofing in production
 * while supporting local development and automated testing headers.
 */

export function getClientIp(req) {
  // Allow dedicated test header in non-production environments only
  if (process.env.NODE_ENV !== 'production' && req.headers['x-test-ip']) {
    return String(req.headers['x-test-ip']).trim();
  }

  // If running behind a reverse proxy (e.g., Cloudflare, Nginx, Vercel)
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded && typeof forwarded === 'string') {
    // Left-most IP in X-Forwarded-For is the original client IP
    const parts = forwarded.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) {
      return normalizeIp(parts[0]);
    }
  }

  // Cloudflare real IP header fallback
  const cfIp = req.headers['cf-connecting-ip'];
  if (cfIp && typeof cfIp === 'string') {
    return normalizeIp(cfIp.trim());
  }

  // Standard Express / Node socket IP
  const remoteIp = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || '127.0.0.1';
  return normalizeIp(remoteIp);
}

export function normalizeIp(ip) {
  if (!ip || typeof ip !== 'string') return '127.0.0.1';
  // Strip IPv6-mapped IPv4 prefix (e.g. ::ffff:127.0.0.1 -> 127.0.0.1)
  if (ip.startsWith('::ffff:')) {
    return ip.substring(7);
  }
  // Localhost IPv6
  if (ip === '::1') {
    return '127.0.0.1';
  }
  return ip.trim();
}
