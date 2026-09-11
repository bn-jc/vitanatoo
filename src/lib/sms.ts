import bcrypt from "bcryptjs";
import { logInfo } from "@/lib/logger";

// ---------------------------------------------------------------------------
// Phone validation  (#7 — single source of truth, no more duplication)
// ---------------------------------------------------------------------------

const VALID_MZ_PREFIXES = ["82", "83", "84", "85", "86", "87"];

export type PhoneValidationResult =
  | { valid: true; cleanPhone: string }
  | { valid: false; error: string };

/**
 * Validates and normalises a Mozambican phone number.
 * Strips non-digits, removes country code (258) prefix if present,
 * and checks that the resulting 9-digit number starts with a known network prefix.
 *
 * Use this everywhere phone input must be validated — do NOT duplicate the logic
 * in individual routes.
 */
export function validateMozambicanPhone(phone: string): PhoneValidationResult {
  let clean = phone.replace(/\D/g, "");

  if (clean.startsWith("258") && clean.length === 12) {
    clean = clean.slice(3);
  }

  const hasValidPrefix = VALID_MZ_PREFIXES.some(p => clean.startsWith(p));

  if (clean.length !== 9 || !hasValidPrefix) {
    return {
      valid: false,
      error:
        "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos das redes Vodacom (84/85), TMCel (82/83) ou Movitel (86/87).",
    };
  }

  return { valid: true, cleanPhone: clean };
}

/**
 * Converts a validated 9-digit Mozambican number to E.164 international format.
 * e.g. "842217064" → "258842217064"
 */
export function formatPhoneNumber(phone: string): string {
  const result = validateMozambicanPhone(phone);
  if (result.valid) return `258${result.cleanPhone}`;

  // Fallback: strip non-digits and return as-is (already international or unrecognised)
  return phone.replace(/\D/g, "");
}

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

// ---------------------------------------------------------------------------
// SMS dispatch
// ---------------------------------------------------------------------------

interface SendSMSParams {
  recipient: string;
  message: string;
}

/** Structured result returned by sendSMS. */
export interface SMSResult {
  success: boolean;
  messageId?: string;
}

/**
 * No SMS provider is currently configured — this logs the message instead of
 * sending it. Wire up a real provider here when one is available.
 */
export async function sendSMS({ recipient, message }: SendSMSParams): Promise<SMSResult> {
  const formattedRecipient = formatPhoneNumber(recipient);

  logInfo(
    "SMS (no provider configured)",
    `Mock sending SMS | To: ${formattedRecipient} | Message: ${message}`
  );

  return { success: true };
}
