/**
 * otp.ts — OTP business logic and SMS notification helpers.
 *
 * Separates prisma-dependent logic from the pure sms.ts library so that
 * sms.ts stays importable in edge/non-Node contexts without a DB adapter.
 *
 * Exports:
 *   SMS_TEMPLATES   — named message templates (#10)
 *   sendOtp()       — one-call OTP generation + storage + dispatch (#9)
 *   notifyGuest()   — send an invitation link to a guest via SMS (#11)
 */

import { prisma } from "@/lib/db";
import { sendSMS, hashOtpCode, validateMozambicanPhone, SMSResult } from "@/lib/sms";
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

  /**
   * Wedding invitation link sent to a guest.
   * guestName is optional — if omitted the message uses a generic greeting.
   */
  guestInvite: (inviteUrl: string, guestName?: string): string => {
    const greeting = guestName ? `Olá ${guestName}` : "Olá";
    return `${greeting}, tem um convite especial à sua espera! Aceda aqui: ${inviteUrl}`;
  },

  /**
   * RSVP reminder nudge for guests who haven't confirmed yet.
   */
  rsvpReminder: (inviteUrl: string, guestName?: string): string => {
    const greeting = guestName ? `Olá ${guestName}` : "Olá";
    return `${greeting}, ainda não confirmou a sua presença. Confirme agora: ${inviteUrl}`;
  },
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

// ---------------------------------------------------------------------------
// #11 — notifyGuest(): send an invitation link via SMS
// Mirrors the notifyAdmins() pattern from email.ts, but for SMS.
// ---------------------------------------------------------------------------

export interface NotifyGuestParams {
  /** Guest phone number (raw input — will be validated internally). */
  phone: string;
  /** Guest's display name for personalised greeting (optional). */
  guestName?: string;
  /** Full public URL to the invitation page, e.g. https://vitana.rsvp/invite/abc123 */
  inviteUrl: string;
  /** Which template to use. Defaults to "invite". */
  template?: "invite" | "rsvpReminder";
  /** Optional custom message body to override standard templates. */
  customMessage?: string;
}

/**
 * Sends a personalised SMS notification to a wedding guest.
 *
 * Usage:
 * ```ts
 * await notifyGuest({
 *   phone: guest.phone,
 *   guestName: guest.name,
 *   inviteUrl: `https://vitana.rsvp/invite/${invitation.id}?g=${guest.id}`,
 * });
 * ```
 */
export async function notifyGuest({
  phone,
  guestName,
  inviteUrl,
  template = "invite",
  customMessage,
}: NotifyGuestParams): Promise<SMSResult> {
  if (!phone) {
    logError("notifyGuest", `Called with empty phone for guest "${guestName ?? "unknown"}"`);
    return { success: false };
  }

  const phoneValidation = validateMozambicanPhone(phone);
  if (!phoneValidation.valid) {
    logError(
      "notifyGuest",
      `Invalid phone "${phone}" for guest "${guestName ?? "unknown"}": ${phoneValidation.error}`
    );
    return { success: false };
  }

  const message = customMessage || (
    template === "rsvpReminder"
      ? SMS_TEMPLATES.rsvpReminder(inviteUrl, guestName)
      : SMS_TEMPLATES.guestInvite(inviteUrl, guestName)
  );

  const result = await sendSMS({ recipient: phoneValidation.cleanPhone, message });

  if (!result.success) {
    logError(
      "notifyGuest",
      `Failed to send ${template} SMS to guest "${guestName ?? "unknown"}" (${phoneValidation.cleanPhone})`
    );
  }

  return result;
}
