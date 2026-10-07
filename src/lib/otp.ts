/**
 * otp.ts — OTP business logic.
 *
 * Separates prisma-dependent logic from the pure sms.ts library so that
 * sms.ts stays importable in edge/non-Node contexts without a DB adapter.
 *
 * Delivery is by email, not SMS — no SMS provider is wired up (see
 * AGENTS.md), so password-reset codes go to the owner's email address via
 * the existing Plunk integration instead. `OtpVerification` stays keyed by
 * phone (identifying the account); only the delivery channel changed.
 *
 * Exports:
 *   EMAIL_TEMPLATES — named message templates
 *   sendOtp()       — one-call OTP generation + storage + dispatch
 */

import { randomInt } from "crypto";
import { prisma } from "@/lib/db";
import { hashOtpCode } from "@/lib/sms";
import { sendEmail } from "@/lib/email";
import { logError, logInfo } from "@/lib/logger";

// ---------------------------------------------------------------------------
// Email message templates
// Centralise all outbound OTP email copy here. Never use bare string
// literals in routes or services — reference a template so copy changes
// stay in one place.
// ---------------------------------------------------------------------------

export const EMAIL_TEMPLATES = {
  otpSubject: "O seu código de redefinição de palavra-passe — Vitana.rsvp",
  otpBody: (code: string): string =>
    `<p>O seu código de verificação Vitana é: <strong style="font-size:1.25rem;letter-spacing:0.1em;">${code}</strong></p>` +
    `<p>Válido por 5 minutos. Não partilhe este código com ninguém.</p>`,
} as const;

// ---------------------------------------------------------------------------
// OTP constants — single source so routes don't hard-code numbers
// ---------------------------------------------------------------------------

export const OTP_EXPIRY_MS = 5 * 60 * 1000;       // 5 minutes
export const OTP_RESEND_COOLDOWN_S = 60;            // seconds
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LOCKOUT_MS = 15 * 60 * 1000;      // 15 minutes

// ---------------------------------------------------------------------------
// sendOtp(): one-call OTP convenience helper
// Encapsulates: cooldown check → code generation → bcrypt hash → DB upsert
// → email dispatch → stale-record cleanup on failure.
// ---------------------------------------------------------------------------

export type SendOtpResult =
  | { success: true }
  | { success: false; error: string; waitSeconds?: number };

/**
 * Generates, stores, and dispatches a 6-digit OTP — keyed by phone (the
 * account identifier), delivered to the given email address.
 *
 * @param cleanPhone  A pre-validated 9-digit Mozambican number (e.g. "842217064").
 *                    Use validateMozambicanPhone() before calling this function.
 * @param email       The address to deliver the code to (the account's User.email).
 */
export async function sendOtp(cleanPhone: string, email: string): Promise<SendOtpResult> {
  // Resend cooldown: check if a recent code already exists
  const existing = await prisma.otpVerification.findUnique({
    where: { phone: cleanPhone },
  });

  // Locked after too many wrong codes: a new code mustn't clear the lock,
  // or each one would buy another round of guesses.
  if (existing?.lockedUntil && new Date(existing.lockedUntil).getTime() > Date.now()) {
    const waitSeconds = Math.ceil((new Date(existing.lockedUntil).getTime() - Date.now()) / 1000);
    const waitMinutes = Math.ceil(waitSeconds / 60);
    return {
      success: false,
      error: `Demasiadas tentativas incorretas. Aguarde ${waitMinutes} minuto(s) antes de pedir um novo código.`,
      waitSeconds,
    };
  }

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

  // Generate OTP (from a secure random source, not Math.random) and persist its hash
  const plainCode = randomInt(100000, 1000000).toString();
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

  // Dispatch email
  const emailSent = await sendEmail({
    to: email,
    subject: EMAIL_TEMPLATES.otpSubject,
    body: EMAIL_TEMPLATES.otpBody(plainCode),
  });

  // Reliability: if the email fails, remove the stale record so the user
  // isn't blocked by a cooldown for a code they never received.
  if (!emailSent) {
    await prisma.otpVerification
      .delete({ where: { phone: cleanPhone } })
      .catch(e => logError("sendOtp cleanup", e));

    return { success: false, error: "Falha ao enviar o e-mail de verificação. Por favor, tente novamente." };
  }

  logInfo("sendOtp", `OTP dispatched to ${email} for account ${cleanPhone}`);
  return { success: true };
}
