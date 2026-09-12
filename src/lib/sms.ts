import bcrypt from "bcryptjs";
import { logError, logInfo } from "@/lib/logger";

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
  /** Africa's Talking message ID, present when the API accepted the request. */
  messageId?: string;
  /** Raw per-recipient status string from Africa's Talking (e.g. "Success"). */
  apiStatus?: string;
}

interface AfricasTalkingRecipient {
  number: string;
  status: string;
  statusCode: number;
  messageId?: string;
  cost?: string;
}

interface AfricasTalkingResponse {
  SMSMessageData?: {
    Message: string;
    Recipients: AfricasTalkingRecipient[];
  };
}

/**
 * Sends an SMS via Africa's Talking (https://africastalking.com).
 *
 * Falls back to mock logging when AFRICASTALKING_API_KEY / AFRICASTALKING_USERNAME
 * are not configured (local dev / CI) — same bypass pattern the old Bitlab
 * integration used.
 */
export async function sendSMS({ recipient, message }: SendSMSParams): Promise<SMSResult> {
  const apiKey = process.env.AFRICASTALKING_API_KEY;
  const username = process.env.AFRICASTALKING_USERNAME;
  const senderId = process.env.AFRICASTALKING_SENDER_ID;
  const formattedRecipient = formatPhoneNumber(recipient);

  if (!apiKey || !username) {
    logInfo(
      "SMS Bypass",
      `No AFRICASTALKING_API_KEY/AFRICASTALKING_USERNAME configured. Mock sending SMS | To: ${formattedRecipient} | Message: ${message}`
    );
    return { success: true };
  }

  const apiUrl = username === "sandbox"
    ? "https://api.sandbox.africastalking.com/version1/messaging"
    : "https://api.africastalking.com/version1/messaging";

  try {
    const body = new URLSearchParams({
      username,
      to: `+${formattedRecipient}`,
      message,
    });
    if (senderId) body.set("from", senderId);

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
        "apiKey": apiKey,
      },
      body: body.toString(),
    });

    const responseBody: AfricasTalkingResponse = await response.json().catch(() => ({}));
    const recipientResult = responseBody.SMSMessageData?.Recipients?.[0];

    if (!response.ok || !recipientResult || recipientResult.status !== "Success") {
      logError(
        "Africa's Talking SMS",
        `Failed to send SMS to +${formattedRecipient}. HTTP ${response.status} | ` +
        `status: ${recipientResult?.status ?? "?"} | message: ${responseBody.SMSMessageData?.Message ?? JSON.stringify(responseBody)}`
      );
      return { success: false, apiStatus: recipientResult?.status };
    }

    logInfo(
      "Africa's Talking SMS",
      `SMS dispatched to +${formattedRecipient} | messageId: ${recipientResult.messageId ?? "n/a"} | status: ${recipientResult.status}`
    );

    return { success: true, messageId: recipientResult.messageId, apiStatus: recipientResult.status };
  } catch (error) {
    logError("Africa's Talking SMS", `Exception while sending SMS to +${formattedRecipient}: ${error}`);
    return { success: false };
  }
}
