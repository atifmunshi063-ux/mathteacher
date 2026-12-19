/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Formats a given phone number and message into a WhatsApp wa.me link.
 * @param phone The recipient's phone number
 * @param message The text message to send
 * @returns A formatted https://wa.me URL
 */
export function generateWhatsAppLink(phone: string, message: string): string {
  if (!phone || typeof phone !== 'string') return '';
  let digits = phone.replace(/\D/g, '');
  // If prefixed with 91, extract the local part to clean any trunk zero
  if (digits.startsWith('91') && digits.length >= 12) {
    digits = digits.slice(2);
  }
  // Strip leading trunk zeros
  digits = digits.replace(/^0+/, '');

  // For 10-digit Indian numbers, format with country code 91
  let cleanPhone = digits.length === 10 ? `91${digits}` : digits;

  const encodedMessage = encodeURIComponent(message || '');
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}
