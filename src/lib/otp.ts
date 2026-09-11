/**
 * otp.ts — OTP business logic.
 *
 * Separates prisma-dependent logic from the pure sms.ts library so that
 * sms.ts stays importable in edge/non-Node contexts without a DB adapter.
 *
 * Exports:
 *   SMS_TEMPLATES   — named message templates (#10)
 *   sendOtp()       — one-call OTP generation + storage + dispatch (#9)
 */

import { prisma } from "@/lib/db";
import { sendSMS, hashOtpCode, SMSResult } from "@/lib/sms";
import { logError, logInfo } from "@/lib/logger";

// ---------------------------------------------------------------------------
// #10 — SMS message templates
// Centralise all outbound SMS copy here. Never use bare string literals in
// routes or services — reference a template so copy changes stay in one place.
// ---------------------------------------------------------------------------

export const SMS_TEMPLATES = {
  /**
   * OTP verification code message.
   * Keep it short — SMS is billed per 160-char segment.
   */
  otp: (code: string): string =>
    `O seu código de verificação Vitana é: ${code}. Válido por 5 minutos. Não partilhe este código com ninguém.`,
} as const;

// ---------------------------------------------------------------------------
// OTP constants — single source so routes don't hard-code numbers
// ---------------------------------------------------------------------------

export const OTP_EXPIRY_MS = 5 * 60 * 1000;       // 5 minutes
export const OTP_RESEND_COOLDOWN_S = 60;            // seconds
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LOCKOUT_MS = 15 * 60 * 1000;      // 15 minutes

// ---------------------------------------------------------------------------
// #9 — sendOtp(): one-call OTP convenience helper
// Encapsulates: cooldown check → code generation → bcrypt hash → DB upsert
// → SMS dispatch → stale-record cleanup on failure.
// ---------------------------------------------------------------------------

export type SendOtpResult =
  | { success: true }
  | { success: false; error: string; waitSeconds?: number };

/**
 * Generates, stores, and dispatches a 6-digit OTP to the given phone number.
 *
 * @param cleanPhone  A pre-validated 9-digit Mozambican number (e.g. "842217064").
 *                    Use validateMozambicanPhone() before calling this function.
 */
export async function sendOtp(cleanPhone: string): Promise<SendOtpResult> {
  // Resend cooldown: check if a recent code already exists
  const existing = await prisma.otpVerification.findUnique({
    where: { phone: cleanPhone },
  });

  if (existing) {
    const secondsElapsed = (Date.now() - new Date(existing.createdAt).getTime()) / 1000;
    if (secondsElapsed < OTP_RESEND_COOLDOWN_S) {
      const waitSeconds = Math.ceil(OTP_RESEND_COOLDOWN_S - secondsElapsed);
      return {
        success: false,
        error: `Aguarde ${waitSeconds} segundo(s) antes de pedir um novo código.`,
        waitSeconds,
      };
    }
  }

  // Generate OTP and persist its hash
  const plainCode = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedCode = await hashOtpCode(plainCode);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  await prisma.otpVerification.upsert({
    where: { phone: cleanPhone },
    update: {
      code: hashedCode,
      expiresAt,
      attempts: 0,
      lockedUntil: null,
      createdAt: new Date(),
    },
    create: {
      phone: cleanPhone,
      code: hashedCode,
      expiresAt,
    },
  });

  // Dispatch SMS
  const smsResult: SMSResult = await sendSMS({
    recipient: cleanPhone,
    message: SMS_TEMPLATES.otp(plainCode),
  });

  // Reliability #5: if SMS fails, remove the stale record so the user isn't
  // blocked by a cooldown for a code they never received.
  if (!smsResult.success) {
    await prisma.otpVerification
      .delete({ where: { phone: cleanPhone } })
      .catch(e => logError("sendOtp cleanup", e));

    return { success: false, error: "Falha ao enviar o SMS de verificação. Por favor, tente novamente." };
  }

  logInfo("sendOtp", `OTP dispatched to ${cleanPhone} | messageId: ${smsResult.messageId ?? "n/a"}`);
  return { success: true };
}
