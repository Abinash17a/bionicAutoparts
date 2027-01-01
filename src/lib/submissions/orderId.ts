import { randomInt } from 'crypto';

// 24 unambiguous uppercase letters (excludes I and O to prevent confusion with 1 and 0)
const PREFIX_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Generates a customer-friendly 6-character Order ID:
 * 1 uppercase letter + 5 digits (e.g. "A48291", "K73905").
 */
export function generateOrderId(): string {
  const letter = PREFIX_LETTERS[randomInt(0, PREFIX_LETTERS.length)];
  const digits = String(randomInt(0, 100000)).padStart(5, '0');
  return `${letter}${digits}`;
}
