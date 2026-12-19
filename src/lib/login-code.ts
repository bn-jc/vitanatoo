/**
 * Codes that prove a phone is the person's: six digits, sent by WhatsApp,
 * for logging in and signing up on the shared app (INSTANCE_MODE=platform),
 * where there's no password. Same rules as the password-reset code
 * (src/lib/otp.ts), with which it shares the OtpVerification row, one per
 * phone: valid 5 minutes, a new one only after 60 seconds, 5 wrong tries
 * lock the phone for 15 minutes (a new code doesn't lift the lock), and
 * only a hash is stored.
 */
import { randomInt } from "crypto";
import { prisma } from "@/lib/db";
import { hashOtpCode, verifyOtpCode } from "@/lib/sms";
import { sendWhatsAppLoginCode } from "@/lib/whatsapp";
import { logError } from "@/lib/logger";
import { OTP_EXPIRY_MS, OTP_LOCKOUT_MS, OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_S } from "@/lib/otp";

export type CodeRefusal = { ok: false; error: string; status: number; waitSeconds?: number };

/**
 * A fresh code for the phone, stored hashed, or why one can't be made yet.
 * `ignoreCooldown`: for /admin only (it hands a code over by hand), which
 * doesn't wait the 60 seconds between codes; a lock still holds.
 */
export async function issueCode(phone: string, { ignoreCooldown = false } = {}): Promise<{ ok: true; code: string } | CodeRefusal> {
  const existing = await prisma.otpVerification.findUnique({ where: { phone } });
  if (existing?.lockedUntil && existing.lockedUntil.getTime() > Date.now()) {
    const waitSeconds = Math.ceil((existing.lockedUntil.getTime() - Date.now()) / 1000);
    return { ok: false, status: 423, waitSeconds, error: `Demasiadas tentativas incorretas. Aguarde ${Math.ceil(waitSeconds / 60)} minuto(s) antes de pedir um novo código.` };
  }
  if (existing && !ignoreCooldown) {
    const elapsed = (Date.now() - existing.createdAt.getTime()) / 1000;
    if (elapsed < OTP_RESEND_COOLDOWN_S) {
      const waitSeconds = Math.ceil(OTP_RESEND_COOLDOWN_S - elapsed);
      return { ok: false, status: 429, waitSeconds, error: `Aguarde ${waitSeconds} segundo(s) antes de pedir um novo código.` };
    }
  }
  const code = randomInt(100000, 1000000).toString();
  const data = { code: await hashOtpCode(code), expiresAt: new Date(Date.now() + OTP_EXPIRY_MS), attempts: 0, lockedUntil: null, createdAt: new Date() };
  await prisma.otpVerification.upsert({ where: { phone }, update: data, create: { phone, ...data } });
  return { ok: true, code };
}

/** Issues a code and sends it to the phone's WhatsApp. On a failed send the code is dropped, so no cooldown blocks a retry. */
export async function sendCodeByWhatsApp(phone: string): Promise<{ ok: true } | CodeRefusal> {
  const issued = await issueCode(phone);
  if (!issued.ok) return issued;
  const sent = await sendWhatsAppLoginCode(phone, issued.code);
  if (!sent.success) {
    await prisma.otpVerification.delete({ where: { phone } }).catch((e) => logError("Login code cleanup", e));
    return { ok: false, status: 502, error: "Não foi possível enviar o código por WhatsApp. Tente novamente dentro de momentos." };
  }
  return { ok: true };
}

/** Whether `code` is the phone's current code. A right one is used up; a wrong one counts towards the lock. */
export async function checkCode(phone: string, code: string): Promise<{ ok: true } | CodeRefusal> {
  const invalid: CodeRefusal = { ok: false, status: 400, error: "Código inválido ou expirado. Peça um novo." };
  const entry = await prisma.otpVerification.findUnique({ where: { phone } });
  if (!entry) return invalid;
  if (entry.lockedUntil && entry.lockedUntil.getTime() > Date.now()) {
    const minutes = Math.ceil((entry.lockedUntil.getTime() - Date.now()) / 60000);
    return { ok: false, status: 423, error: `Demasiadas tentativas incorretas. Tente novamente em ${minutes} minuto(s).` };
  }
  if (entry.expiresAt.getTime() < Date.now()) {
    await prisma.otpVerification.delete({ where: { phone } }).catch((e) => logError("Expired code cleanup", e));
    return { ok: false, status: 400, error: "O código expirou. Peça um novo." };
  }
  if (!/^\d{6}$/.test(code.trim()) || !(await verifyOtpCode(code.trim(), entry.code))) {
    const attempts = entry.attempts + 1;
    const lock = attempts >= OTP_MAX_ATTEMPTS;
    await prisma.otpVerification.update({
      where: { phone },
      data: { attempts, lockedUntil: lock ? new Date(Date.now() + OTP_LOCKOUT_MS) : undefined },
    });
    if (lock) return { ok: false, status: 423, error: `Demasiadas tentativas incorretas. Tente novamente em ${OTP_LOCKOUT_MS / 60000} minutos.` };
    return { ok: false, status: 400, error: `Código incorreto. ${OTP_MAX_ATTEMPTS - attempts} tentativa(s) restante(s).` };
  }
  await prisma.otpVerification.delete({ where: { phone } });
  return { ok: true };
}
