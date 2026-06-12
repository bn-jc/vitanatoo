import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendSMS, hashOtpCode, validateMozambicanPhone } from "@/lib/sms";
import { logError } from "@/lib/logger";
import { SMS_TEMPLATES } from "@/lib/otp";

/** Minimum seconds a user must wait before requesting a new OTP code. */
const RESEND_COOLDOWN_SECONDS = 60;

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip, "otp_send", 3, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de envio de código. Aguarde um momento antes de tentar novamente." },
        { status: 429 }
      );
    }

    const { phone } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Número de telemóvel é obrigatório." }, { status: 400 });
    }

    // Reliability #7: single-source phone validation (no duplication)
    const phoneValidation = validateMozambicanPhone(phone);
    if (!phoneValidation.valid) {
      return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
    }
    const { cleanPhone } = phoneValidation;

    // -----------------------------------------------------------------------
    // Security #3: Resend cooldown
    // Prevent a caller from immediately invalidating the previous code and
    // forcing the brute-force window to restart from scratch.
    // -----------------------------------------------------------------------
    const existing = await prisma.otpVerification.findUnique({
      where: { phone: cleanPhone },
    });

    if (existing) {
      const secondsSinceLastSend = (Date.now() - new Date(existing.createdAt).getTime()) / 1000;
      if (secondsSinceLastSend < RESEND_COOLDOWN_SECONDS) {
        const waitSeconds = Math.ceil(RESEND_COOLDOWN_SECONDS - secondsSinceLastSend);
        return NextResponse.json(
          { error: `Aguarde ${waitSeconds} segundo(s) antes de pedir um novo código.`, waitSeconds },
          { status: 429 }
        );
      }
    }

    // -----------------------------------------------------------------------
    // Generate OTP + hash before persistence
    // Security #4: Never store the raw code.
    // -----------------------------------------------------------------------
    const plainCode = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedCode = await hashOtpCode(plainCode);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Upsert — also clears any previous lock and resets the attempt counter
    // (Security #1: attempt count only applies to the current code window).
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

    // Send the plain code via SMS (only place it ever leaves the server)
    const message = SMS_TEMPLATES.otp(plainCode);
    const smsResult = await sendSMS({ recipient: cleanPhone, message });

    // Reliability #5: if SMS dispatch fails, remove the stale DB record so the
    // user isn't locked in a cooldown window with an undeliverable code.
    if (!smsResult.success) {
      await prisma.otpVerification
        .delete({ where: { phone: cleanPhone } })
        .catch(e => logError("OTP send cleanup", e));

      return NextResponse.json(
        { error: "Falha ao enviar o SMS de verificação. Por favor, tente novamente." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logError("OTP send", error); // Reliability #8
    return NextResponse.json({ error: "Erro ao enviar o código de verificação." }, { status: 500 });
  }
}
