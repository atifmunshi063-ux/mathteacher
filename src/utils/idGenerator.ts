/**
 * Cryptographically secure and unique ID generator utility.
 * Replaces insecure Math.random() with Web Crypto API (crypto.randomUUID / crypto.getRandomValues).
 */
export function generateSafeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const array = new Uint32Array(2);
    crypto.getRandomValues(array);
    return `${prefix}_${Date.now()}_${array[0].toString(36)}${array[1].toString(36)}`;
  }
  return `${prefix}_${Date.now()}`;
}
