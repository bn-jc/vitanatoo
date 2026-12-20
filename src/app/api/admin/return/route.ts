import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { login } from "@/lib/auth";
import { isPlatformInstance } from "@/lib/instance-mode";
import { getSession } from "@/lib/session";
import { logError } from "@/lib/logger";

/** "Voltar à administração": an admin acting as a customer is logged back in as themselves. */
export async function POST() {
  if (!isPlatformInstance()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  const session = await getSession();
  if (!session?.admin) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const admin = await prisma.user.findUnique({ where: { id: session.admin.id }, select: { id: true, phone: true, name: true, sessionVersion: true } });
    if (!admin) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    await login(admin);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Admin return", error);
    return NextResponse.json({ error: "Erro ao voltar à administração." }, { status: 500 });
  }
}
