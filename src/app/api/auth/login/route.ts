import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { validateMozambicanPhone } from "@/lib/sms";
import { logError } from "@/lib/logger";
import bcrypt from "bcryptjs";
import { login } from "@/lib/auth";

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

    const { phone, password } = await req.json();

    if (!phone) {
      return NextResponse.json({ error: "Número de telemóvel é obrigatório." }, { status: 400 });
    }

    if (!password) {
      return NextResponse.json({ error: "A palavra-passe é obrigatória." }, { status: 400 });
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

    // Check if the user has a password set (legacy passwordless users)
    if (!user.password) {
      return NextResponse.json(
        {
          error: "Esta conta ainda não tem uma palavra-passe definida. Por favor, utilize o link 'Esqueceu-se da palavra-passe?' abaixo para definir a sua senha de acesso.",
        },
        { status: 400 }
      );
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Palavra-passe incorreta." },
        { status: 400 }
      );
    }

    // Log the user in and establish cookie session
    await login({ id: user.id, phone: user.phone, name: user.name, role: user.role });

    return NextResponse.json({
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role }
    });
  } catch (error) {
    logError("Login route", error);
    return NextResponse.json({ error: "Erro ao iniciar sessão." }, { status: 500 });
  }
}
