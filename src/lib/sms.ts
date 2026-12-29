import bcrypt from "bcryptjs";

// ---------------------------------------------------------------------------
// OTP helpers — security-critical
// ---------------------------------------------------------------------------

const BCRYPT_ROUNDS = 10;

/**
 * Hashes a plain-text OTP code with bcrypt so the database never holds the raw value.
 */
export async function hashOtpCode(code: string): Promise<string> {
  return bcrypt.hash(code, BCRYPT_ROUNDS);
}

/**
 * Verifies a user-supplied OTP against its stored bcrypt hash.
 * bcrypt.compare is inherently timing-safe (prevents side-channel attacks).
 */
export async function verifyOtpCode(plainCode: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainCode, hash);
}

/** How many tries are left after a wrong code. */
export const triesLeft = (n: number) => (n === 1 ? "Resta 1 tentativa." : `Restam ${n} tentativas.`);
