import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyOtpCode, validateMozambicanPhone } from "@/lib/sms";
import { logError } from "@/lib/logger";
import { login } from "@/lib/auth";

/** Maximum failed attempts before the code is locked. */
const MAX_ATTEMPTS = 5;

/** How long (ms) to lock out after exceeding MAX_ATTEMPTS. */
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    // IP-level gate: broad protection against distributed attacks
    if (!checkRateLimit(ip, "otp_verify", 10, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de verificação. Aguarde um momento antes de tentar novamente." },
        { status: 429 }
      );
    }

    const { phone, code } = await req.json();

    if (!phone || !code) {
      return NextResponse.json(
        { error: "Número de telemóvel e código são obrigatórios." },
        { status: 400 }
      );
    }

    // Reliability #7: single-source phone validation (no duplication)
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

    // -----------------------------------------------------------------------
    // Security #1: Phone-level lock check
    // If the record is locked (too many wrong guesses), reject immediately
    // regardless of IP — this closes the distributed-IP attack vector.
    // -----------------------------------------------------------------------
    if (otpEntry.lockedUntil && new Date() < new Date(otpEntry.lockedUntil)) {
      const remainingMs = new Date(otpEntry.lockedUntil).getTime() - Date.now();
      const remainingMinutes = Math.ceil(remainingMs / 60000);
      return NextResponse.json(
        {
          error: `Código bloqueado devido a demasiadas tentativas incorretas. Tente novamente em ${remainingMinutes} minuto(s) ou peça um novo código.`,
          lockedMinutes: remainingMinutes,
        },
        { status: 423 } // 423 Locked
      );
    }

    // Expiration check
    if (new Date() > new Date(otpEntry.expiresAt)) {
      await prisma.otpVerification
        .delete({ where: { phone: cleanPhone } })
        .catch(e => console.error("Failed to delete expired OTP entry:", e));

      return NextResponse.json(
        { error: "Código de verificação expirado. Por favor, peça um novo." },
        { status: 400 }
      );
    }

    // -----------------------------------------------------------------------
    // Security #2 + #4: Constant-time hash comparison via bcrypt.compare
    // — timing-safe: always runs the full comparison regardless of result
    // — hash-based: we compare against the stored hash, never the raw code
    // -----------------------------------------------------------------------
    const isMatch = await verifyOtpCode(code.trim(), otpEntry.code);

    if (!isMatch) {
      const newAttempts = otpEntry.attempts + 1;
      const shouldLock = newAttempts >= MAX_ATTEMPTS;

      // Security #1: Increment attempt counter; lock if threshold reached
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

    // Code is valid — delete the record so it cannot be reused
    await prisma.otpVerification.delete({ where: { phone: cleanPhone } });

    // Look up user and create session (auth flow)
    const user = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (user) {
      await login({ id: user.id, phone: user.phone, name: user.name, role: user.role });
      return NextResponse.json({
        user: { id: user.id, phone: user.phone, name: user.name, role: user.role },
      });
    }

    // No user found — generic verification success (e.g. phone number check)
    return NextResponse.json({ success: true });
  } catch (error) {
    logError("OTP verify", error);
    return NextResponse.json({ error: "Erro ao verificar o código." }, { status: 500 });
  }
}
