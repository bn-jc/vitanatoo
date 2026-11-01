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

/** Whether the number was written with an international prefix ("+" or "00"). */
function hasInternationalPrefix(phone: string): boolean {
  const trimmed = phone.trim();
  return trimmed.startsWith("+") || /^00[1-9]/.test(trimmed.replace(/\D/g, ""));
}

/** Digits of an internationally-written number, without the "+"/"00". */
function internationalDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return phone.trim().startsWith("+") ? digits : digits.replace(/^00/, "");
}

const GUEST_PHONE_ERROR =
  "Telemóvel inválido. Use um número moçambicano (ex.: 84 123 4567) ou um número estrangeiro com o indicativo do país (ex.: +351 912 345 678).";

/**
 * Validates and normalises a guest's phone number, which may be from any
 * country (guests abroad get their WhatsApp messages too).
 *
 * - A Mozambican number (with or without +258) is stored as its 9 digits,
 *   exactly as validateMozambicanPhone() does, so existing guests are unchanged.
 * - Any other number must carry its country code — written with "+" or "00",
 *   or as 11 to 15 bare digits (a spreadsheet often drops the "+") — and is
 *   stored as "+" and its digits (E.164), e.g. "+351912345678".
 *
 * The owner's own login number stays Mozambican (validateMozambicanPhone).
 */
export function validateGuestPhone(phone: string): PhoneValidationResult {
  const digits = phone.replace(/\D/g, "");

  if (hasInternationalPrefix(phone)) {
    const intl = internationalDigits(phone);
    if (intl.startsWith("258")) {
      const mz = validateMozambicanPhone(intl);
      return mz.valid ? mz : { valid: false, error: GUEST_PHONE_ERROR };
    }
    if (intl.length < 8 || intl.length > 15 || intl.startsWith("0")) {
      return { valid: false, error: GUEST_PHONE_ERROR };
    }
    return { valid: true, cleanPhone: `+${intl}` };
  }

  const mz = validateMozambicanPhone(digits);
  if (mz.valid) return mz;

  if (digits.length >= 11 && digits.length <= 15 && !digits.startsWith("258") && !digits.startsWith("0")) {
    return { valid: true, cleanPhone: `+${digits}` };
  }

  return { valid: false, error: GUEST_PHONE_ERROR };
}

/**
 * Converts a stored phone number to the international digits WhatsApp wants
 * (E.164 without the "+"):
 * a 9-digit Mozambican number gets 258 ("842217064" → "258842217064"), and a
 * number stored with its country code ("+351912345678") keeps it
 * ("351912345678").
 */
export function formatPhoneNumber(phone: string): string {
  if (hasInternationalPrefix(phone)) {
    const intl = internationalDigits(phone);
    const mz = intl.startsWith("258") ? validateMozambicanPhone(intl) : null;
    return mz?.valid ? `258${mz.cleanPhone}` : intl;
  }

  const result = validateMozambicanPhone(phone);
  if (result.valid) return `258${result.cleanPhone}`;

  // Fallback: strip non-digits and return as-is (already international or unrecognised)
  return phone.replace(/\D/g, "");
}
