import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_SESSION_HOURS, isAdminSecret, signAdminSession } from "@/lib/admin-auth";
import { isPlatformInstance } from "@/lib/instance-mode";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/** /admin's sign-in: the ADMIN_SECRET once, then an admin session cookie for 12 hours. */
export async function POST(req: NextRequest) {
  if (!isPlatformInstance()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  if (!checkRateLimit(getClientIp(req), "admin_session", 5, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarde 15 minutos." }, { status: 429 });
  }
  const { secret } = await req.json().catch(() => ({}));
  if (typeof secret !== "string" || !isAdminSecret(secret)) {
    return NextResponse.json({ error: "Chave de administração incorreta." }, { status: 401 });
  }
  const token = await signAdminSession();
  if (!token) return NextResponse.json({ error: "ADMIN_SECRET não está configurado." }, { status: 500 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_HOURS * 60 * 60,
  });
  return res;
}

/** Signs out of /admin on this browser. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
