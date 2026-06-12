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

    if (!checkRateLimit(ip, "login", 5, 60 * 1000)) {
      return NextResponse.json(
        { error: "Demasiadas tentativas. Aguarde um momento antes de tentar novamente." },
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

    // Check user exists — if not, signal the client to offer the signup path
    const user = await prisma.user.findUnique({ where: { phone: cleanPhone } });
    if (!user) {
      return NextResponse.json(
        {
          notFound: true,
          error: "Este número não está registado. Deseja criar uma conta?",
        },
        { status: 404 }
      );
    }

    // Send OTP via our convenience helper (handles cooldown, hash, DB, dispatch)
    const otpResult = await sendOtp(cleanPhone);
    if (!otpResult.success) {
      return NextResponse.json(
        { error: otpResult.error, waitSeconds: (otpResult as any).waitSeconds },
        { status: 429 }
      );
    }

    return NextResponse.json({ pendingVerification: true });
  } catch (error) {
    logError("Login route", error);
    return NextResponse.json({ error: "Erro ao iniciar sessão." }, { status: 500 });
  }
}
