import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { validateMozambicanPhone } from "@/lib/sms";
import { sendOtp } from "@/lib/otp";
import { logError } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip, "signup", 3)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas de registo. Aguarde um momento antes de tentar novamente." },
        { status: 429 }
      );
    }

    const { phone, name, password } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Número de telemóvel é obrigatório." }, { status: 400 });
    }

    if (!password || password.trim().length < 6) {
      return NextResponse.json({ error: "A palavra-passe deve ter pelo menos 6 caracteres." }, { status: 400 });
    }

    const phoneValidation = validateMozambicanPhone(phone);
    if (!phoneValidation.valid) {
      return NextResponse.json({ error: phoneValidation.error }, { status: 400 });
    }
    const { cleanPhone } = phoneValidation;

    const existing = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return NextResponse.json({ error: "Este número já está registado." }, { status: 400 });
    }

    // Send OTP SMS
    const otpResult = await sendOtp(cleanPhone);
    if (!otpResult.success) {
      return NextResponse.json(
        { error: otpResult.error, waitSeconds: (otpResult as any).waitSeconds },
        { status: 429 }
      );
    }

    return NextResponse.json({ pendingVerification: true });
  } catch (error) {
    logError("Signup route", error);
    return NextResponse.json({ error: "Erro ao iniciar o registo." }, { status: 500 });
  }
}
