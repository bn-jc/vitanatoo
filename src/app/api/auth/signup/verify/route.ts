import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { readSignup, takenProblems } from "@/lib/signup";
import { checkCode } from "@/lib/login-code";
import { login } from "@/lib/auth";
import { platformOnly } from "@/lib/platform-only";
import { logError } from "@/lib/logger";

/**
 * Sign-up, step 2: the code from WhatsApp proves the phone is theirs, and
 * the account is created and logged in. The details are checked again, as
 * they may have changed or been taken since the code was sent.
 */
export async function POST(req: NextRequest) {
  const notHere = platformOnly();
  if (notHere) return notHere;
  if (!checkRateLimit(getClientIp(req), "signup_verify", 10, 60 * 1000)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarde um momento." }, { status: 429 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const { input, problems } = readSignup(body);
    const all = { ...(await takenProblems(input)), ...problems };
    if (Object.keys(all).length > 0) return NextResponse.json({ error: "Verifique os dados.", problems: all }, { status: 400 });
    const result = await checkCode(input.phone, typeof body.code === "string" ? body.code : "");
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    let user;
    try {
      user = await prisma.user.create({
        data: { phone: input.phone, handle: input.handle, name: input.name, email: input.email },
      });
    } catch (error) {
      // Taken between the check and now (two sign-ups at once).
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return NextResponse.json({ error: "Este número ou endereço acabou de ser usado. Escolha outro." }, { status: 409 });
      }
      throw error;
    }
    await login(user);
    return NextResponse.json({ user: { id: user.id, phone: user.phone, name: user.name, handle: user.handle } }, { status: 201 });
  } catch (error) {
    logError("Signup verify", error);
    return NextResponse.json({ error: "Erro ao criar a conta." }, { status: 500 });
  }
}
