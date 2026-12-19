import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateMozambicanPhone } from "@/lib/phone";
import { logError } from "@/lib/logger";
import bcrypt from "bcryptjs";
import { login } from "@/lib/auth";
import { CLEARED_LOGIN_LOCK, loginLockMinutesLeft, recordFailedLogin } from "@/lib/login-lockout";
import { notOnPlatform } from "@/lib/platform-only";

export async function POST(req: NextRequest) {
  // The shared app logs in by WhatsApp code (/api/auth/code/*): no passwords.
  const notHere = notOnPlatform();
  if (notHere) return notHere;
  try {
    const ip = getClientIp(req);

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

    // Locked after too many wrong passwords in a row (per account, so it
    // holds whatever IP the guesses come from). Checked before the password,
    // so a guess made while locked tells nothing.
    const lockedMinutes = loginLockMinutesLeft(user);
    if (lockedMinutes > 0) {
      return lockedResponse(lockedMinutes);
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const nowLocked = await recordFailedLogin(user.id);
      if (nowLocked > 0) return lockedResponse(nowLocked);
      return NextResponse.json(
        { error: "Palavra-passe incorreta." },
        { status: 400 }
      );
    }

    if (user.failedLoginAttempts > 0 || user.loginLockedUntil) {
      await prisma.user.update({ where: { id: user.id }, data: CLEARED_LOGIN_LOCK });
    }

    // Log the user in and establish cookie session
    await login(user);

    return NextResponse.json({
      user: { id: user.id, phone: user.phone, name: user.name }
    });
  } catch (error) {
    logError("Login route", error);
    return NextResponse.json({ error: "Erro ao iniciar sessão." }, { status: 500 });
  }
}

function lockedResponse(minutes: number) {
  return NextResponse.json(
    {
      error: `Demasiadas tentativas com a palavra-passe errada. Tente novamente em ${minutes} minuto(s), ou redefina a palavra-passe em "Esqueceu-se?".`,
      lockedMinutes: minutes,
    },
    { status: 423 }
  );
}
