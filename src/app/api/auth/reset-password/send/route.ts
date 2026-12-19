import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateMozambicanPhone } from "@/lib/phone";
import { sendOtp } from "@/lib/otp";
import { logError } from "@/lib/logger";
import { notOnPlatform } from "@/lib/platform-only";

export async function POST(req: NextRequest) {
  // The shared app logs in by WhatsApp code (/api/auth/code/*): no passwords.
  const notHere = notOnPlatform();
  if (notHere) return notHere;
  try {
    const ip = getClientIp(req);

    // Limit password reset attempts to 3 requests per minute per IP
    if (!checkRateLimit(ip, "reset_password_send", 3, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de redefinição de palavra-passe. Aguarde um momento." },
        { status: 429 }
      );
    }

    const { phone } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Número de telemóvel é obrigatório." }, { status: 400 });
    }

    const phoneValidation = validateMozambicanPhone(phone);
    if (!phoneValidation.valid) {
      return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
    }
    const { cleanPhone } = phoneValidation;

    // Verify user exists before sending an email
    const user = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (!user) {
      return NextResponse.json(
        { error: "Este número não está associado a nenhuma conta." },
        { status: 404 }
      );
    }

    if (!user.email) {
      return NextResponse.json(
        { error: "Esta conta não tem um e-mail configurado. Adicione um e-mail no seu perfil para poder redefinir a palavra-passe." },
        { status: 400 }
      );
    }

    // Send OTP via email
    const otpResult = await sendOtp(cleanPhone, user.email);
    if (!otpResult.success) {
      return NextResponse.json(
        { error: otpResult.error, waitSeconds: otpResult.waitSeconds },
        { status: 429 }
      );
    }

    const maskedEmail = user.email.replace(/^(.{1,2}).*(@.*)$/, "$1***$2");
    return NextResponse.json({ success: true, maskedEmail });
  } catch (error) {
    logError("Reset password send route", error);
    return NextResponse.json({ error: "Erro ao enviar código de redefinição." }, { status: 500 });
  }
}
