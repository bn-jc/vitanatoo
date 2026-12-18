import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { readSignup, takenProblems } from "@/lib/signup";
import { sendCodeByWhatsApp } from "@/lib/login-code";
import { platformOnly } from "@/lib/platform-only";
import { logError } from "@/lib/logger";

/** Sign-up, step 1: the details are checked, then a code goes to the phone's WhatsApp. */
export async function POST(req: NextRequest) {
  const notHere = platformOnly();
  if (notHere) return notHere;
  if (!checkRateLimit(getClientIp(req), "signup_start", 5, 60 * 1000)) {
    return NextResponse.json({ error: "Demasiados pedidos. Aguarde um momento." }, { status: 429 });
  }
  try {
    const { input, problems } = readSignup(await req.json().catch(() => ({})));
    const all = { ...(await takenProblems(input)), ...problems };
    if (Object.keys(all).length > 0) return NextResponse.json({ error: "Verifique os dados.", problems: all }, { status: 400 });
    const sent = await sendCodeByWhatsApp(input.phone);
    if (!sent.ok) return NextResponse.json({ error: sent.error, waitSeconds: sent.waitSeconds }, { status: sent.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Signup start", error);
    return NextResponse.json({ error: "Erro ao enviar o código." }, { status: 500 });
  }
}
