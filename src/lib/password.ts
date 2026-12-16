import { randomInt } from "node:crypto";

export const MIN_PASSWORD_LENGTH = 12;

// No look-alike characters (0/O, 1/l/I) so a temporary password is easy to read out.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

/** A random temporary password like "Kp7w-Rt3m-Xa9q". */
export function generateTemporaryPassword(): string {
  const group = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${group()}-${group()}-${group()}`;
}
