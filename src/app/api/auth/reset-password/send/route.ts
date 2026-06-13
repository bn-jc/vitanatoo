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

    // Verify user exists before sending SMS
    const user = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (!user) {
      return NextResponse.json(
        { error: "Este número não está associado a nenhuma conta." },
        { status: 404 }
      );
    }

    // Send OTP via SMS
    const otpResult = await sendOtp(cleanPhone);
    if (!otpResult.success) {
      return NextResponse.json(
        { error: otpResult.error, waitSeconds: (otpResult as any).waitSeconds },
        { status: 429 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logError("Reset password send route", error);
    return NextResponse.json({ error: "Erro ao enviar código de redefinição." }, { status: 500 });
  }
}
