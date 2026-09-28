// Phone validation — the single source of truth, shared by the API routes and
// the client-side bulk import. Kept apart from sms.ts so client bundles don't
// pull in bcryptjs.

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
