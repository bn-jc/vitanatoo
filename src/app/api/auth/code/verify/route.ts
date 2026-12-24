import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateMozambicanPhone } from "@/lib/phone";
import { checkCode } from "@/lib/login-code";
import { findAccountByPhone } from "@/lib/login-phones";
import { login } from "@/lib/auth";
import { CLEARED_LOGIN_LOCK } from "@/lib/login-lockout";
import { platformOnly } from "@/lib/platform-only";
import { logError } from "@/lib/logger";

/** Login on the shared app, step 2: the code from WhatsApp logs the account in. */
export async function POST(req: NextRequest) {
  const notHere = platformOnly();
  if (notHere) return notHere;
  if (!checkRateLimit(getClientIp(req), "login_code_verify", 10, 60 * 1000)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarde um momento." }, { status: 429 });
  }
  try {
    const { phone, code } = await req.json().catch(() => ({}));
    const check = validateMozambicanPhone(typeof phone === "string" ? phone : "");
    if (!check.valid) return NextResponse.json({ error: check.error }, { status: 400 });
    const result = await checkCode(check.cleanPhone, typeof code === "string" ? code : "");
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    const user = await findAccountByPhone(check.cleanPhone);
    if (!user) return NextResponse.json({ error: "Código inválido ou expirado. Peça um novo." }, { status: 400 });
    if (user.failedLoginAttempts > 0 || user.loginLockedUntil) {
      await prisma.user.update({ where: { id: user.id }, data: CLEARED_LOGIN_LOCK });
    }
    await login(user);
    return NextResponse.json({ user: { id: user.id, phone: user.phone, name: user.name } });
  } catch (error) {
    logError("Login code verify", error);
    return NextResponse.json({ error: "Erro ao verificar o código." }, { status: 500 });
  }
}
