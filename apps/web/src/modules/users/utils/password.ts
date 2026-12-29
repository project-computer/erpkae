/**
 * A starting password the admin hands to a new colleague: 16 characters, no look-alike pairs
 * (0/O, 1/l/I), from the browser's cryptographic generator. The holder changes it afterwards.
 */
const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const generatePassword = (length = 16): string => {
  const values = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(values, (value) => ALPHABET[value % ALPHABET.length]).join('');
};

/** Letters, digits, dot, underscore and hyphen only; the API accepts the same set. */
export const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;
