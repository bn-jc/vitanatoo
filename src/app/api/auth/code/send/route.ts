import { NextRequest, NextResponse } from "next/server";
import { findAccountByPhone } from "@/lib/login-phones";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateMozambicanPhone } from "@/lib/phone";
import { sendCodeByWhatsApp } from "@/lib/login-code";
import { platformOnly } from "@/lib/platform-only";
import { logError } from "@/lib/logger";

/** What the page says whatever the number: it mustn't tell who has an account. */
const SENT = "Se este número tiver conta, enviámos um código por WhatsApp.";

/**
 * Login on the shared app, step 1: a code by WhatsApp to the account's
 * phone (its own, or another added in /admin). The answer is the same whether or not the number has an account,
 * whether the code went or the number is waiting out a cooldown or lock, so
 * the page can't be used to find out who's a customer.
 */
export async function POST(req: NextRequest) {
  const notHere = platformOnly();
  if (notHere) return notHere;
  if (!checkRateLimit(getClientIp(req), "login_code_send", 5, 60 * 1000)) {
    return NextResponse.json({ error: "Demasiados pedidos. Aguarde um momento." }, { status: 429 });
  }
  try {
    const { phone } = await req.json().catch(() => ({}));
    const check = validateMozambicanPhone(typeof phone === "string" ? phone : "");
    if (!check.valid) return NextResponse.json({ error: check.error }, { status: 400 });
    const user = await findAccountByPhone(check.cleanPhone);
    if (user) {
      const sent = await sendCodeByWhatsApp(check.cleanPhone);
      // A failed send isn't hidden: the person can't tell it from no account
      // otherwise, and would wait for a code that isn't coming.
      if (!sent.ok && sent.status === 502) return NextResponse.json({ error: sent.error }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: SENT });
  } catch (error) {
    logError("Login code send", error);
    return NextResponse.json({ error: "Erro ao enviar o código." }, { status: 500 });
  }
}
