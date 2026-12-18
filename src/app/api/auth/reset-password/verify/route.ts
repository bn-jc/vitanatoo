import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyOtpCode } from "@/lib/sms";
import { validateMozambicanPhone } from "@/lib/phone";
import { logError } from "@/lib/logger";
import { login } from "@/lib/auth";
import { CLEARED_LOGIN_LOCK } from "@/lib/login-lockout";
import bcrypt from "bcryptjs";
import { notOnPlatform } from "@/lib/platform-only";

const MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(req: NextRequest) {
  // The shared app logs in by WhatsApp code (/api/auth/code/*): no passwords.
  const notHere = notOnPlatform();
  if (notHere) return notHere;
  try {
    const ip = getClientIp(req);

    if (!checkRateLimit(ip, "reset_password_verify", 10, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de verificação. Aguarde um momento." },
        { status: 429 }
      );
    }

    const { phone, code, newPassword } = await req.json();

    if (!phone || !code) {
      return NextResponse.json(
        { error: "Número de telemóvel e código são obrigatórios." },
        { status: 400 }
      );
    }

    if (!newPassword || newPassword.trim().length < 6) {
      return NextResponse.json(
        { error: "A nova palavra-passe deve ter pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const phoneValidation = validateMozambicanPhone(phone);
    if (!phoneValidation.valid) {
      return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
    }
    const { cleanPhone } = phoneValidation;

    // Retrieve the OTP record
    const otpEntry = await prisma.otpVerification.findUnique({
      where: { phone: cleanPhone },
    });

    if (!otpEntry) {
      return NextResponse.json(
        { error: "Código de verificação inválido ou expirado." },
        { status: 400 }
      );
    }

    // Lockout check
    if (otpEntry.lockedUntil && new Date() < new Date(otpEntry.lockedUntil)) {
      const remainingMs = new Date(otpEntry.lockedUntil).getTime() - Date.now();
      const remainingMinutes = Math.ceil(remainingMs / 60000);
      return NextResponse.json(
        {
          error: `Código bloqueado devido a demasiadas tentativas incorretas. Tente novamente em ${remainingMinutes} minuto(s) ou peça um novo código.`,
          lockedMinutes: remainingMinutes,
        },
        { status: 423 }
      );
    }

    // Expiration check
    if (new Date() > new Date(otpEntry.expiresAt)) {
      await prisma.otpVerification
        .delete({ where: { phone: cleanPhone } })
        .catch(e => logError("Delete expired OTP entry", e));

      return NextResponse.json(
        { error: "Código de verificação expirado. Por favor, peça um novo." },
        { status: 400 }
      );
    }

    // Verify code matching
    const isMatch = await verifyOtpCode(code.trim(), otpEntry.code);

    if (!isMatch) {
      const newAttempts = otpEntry.attempts + 1;
      const shouldLock = newAttempts >= MAX_ATTEMPTS;

      await prisma.otpVerification.update({
        where: { phone: cleanPhone },
        data: {
          attempts: newAttempts,
          lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : undefined,
        },
      });

      if (shouldLock) {
        return NextResponse.json(
          {
            error: `Código bloqueado após ${MAX_ATTEMPTS} tentativas incorretas. Aguarde 15 minutos ou peça um novo código.`,
            lockedMinutes: 15,
          },
          { status: 423 }
        );
      }

      const remaining = MAX_ATTEMPTS - newAttempts;
      return NextResponse.json(
        { error: `Código de verificação incorreto. ${remaining} tentativa(s) restante(s).`, attemptsRemaining: remaining },
        { status: 400 }
      );
    }

    // Code is valid — delete the OTP record
    await prisma.otpVerification.delete({ where: { phone: cleanPhone } });

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);

    // Update user's password in the database. Bumping sessionVersion ends
    // every session from before (whoever forgot or lost the password may not
    // be the only one logged in); proving the emailed code also clears a
    // login lock, so guessing at the password can never shut the owner out.
    const user = await prisma.user.update({
      where: { phone: cleanPhone },
      data: { password: hashedPassword, sessionVersion: { increment: 1 }, ...CLEARED_LOGIN_LOCK }
    });

    // Establish session cookie directly for the user, under the new version
    await login(user);

    return NextResponse.json({
      user: { id: user.id, phone: user.phone, name: user.name }
    });
  } catch (error) {
    logError("Reset password verify route", error);
    return NextResponse.json({ error: "Erro ao verificar o código e redefinir palavra-passe." }, { status: 500 });
  }
}
