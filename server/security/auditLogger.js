/**
 * Security Event & Audit Logger
 * Provides structured monitoring for authentication events, rate limits,
 * bot detection, and privilege escalation attempts.
 *
 * CRITICAL RULE: Never log sensitive information (passwords, PINs, raw JWT tokens, API keys).
 */

export function maskIdentifier(identifier) {
  if (!identifier || typeof identifier !== 'string') return '[empty]';
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    const [user, domain] = trimmed.split('@');
    const maskedUser = user.length <= 2 ? `${user[0]}*` : `${user.slice(0, 2)}***${user.slice(-1)}`;
    return `${maskedUser}@${domain}`;
  }
  if (trimmed.length > 4) {
    return `${trimmed.slice(0, 2)}***${trimmed.slice(-2)}`;
  }
  return '***';
}

export function logSecurityEvent({ type, ip, target, status = 'WARN', details = {} }) {
  const timestamp = new Date().toISOString();
  const safeTarget = target ? maskIdentifier(target) : 'N/A';
  
  // Sanitize details: strip any potential passwords, tokens, or pins
  const safeDetails = { ...details };
  delete safeDetails.password;
  delete safeDetails.pin;
  delete safeDetails.parentPinOrPhone;
  delete safeDetails.token;
  delete safeDetails.authorization;
  delete safeDetails.jwt;

  const logMessage = `[SECURITY_EVENT] [${timestamp}] [${status}] type="${type}" ip="${ip}" target="${safeTarget}" details=${JSON.stringify(safeDetails)}`;

  if (status === 'ALERT' || status === 'ERROR') {
    console.error(`🚨 ${logMessage}`);
  } else if (status === 'WARN') {
    console.warn(`⚠️ ${logMessage}`);
  } else {
    console.log(`🛡️ ${logMessage}`);
  }
}
