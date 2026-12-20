import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { login } from "@/lib/auth";
import { isAdminAccount } from "@/lib/admin-auth";
import { realAccount } from "@/lib/admin-acting";
import { isPlatformInstance } from "@/lib/instance-mode";
import { getSession } from "@/lib/session";
import { logError, logInfo } from "@/lib/logger";

/**
 * "Entrar como cliente": an admin account (ADMIN_PHONES, logged in by code;
 * never the ADMIN_SECRET bearer, which has nobody to go back to) opens this
 * customer's dashboard as them, to help (src/lib/admin-acting.ts).
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isPlatformInstance()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  const session = await getSession();
  if (!session || !(await isAdminAccount())) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  const { id } = await params;
  try {
    const me = realAccount(session);
    const admin = await prisma.user.findUnique({ where: { id: me.id }, select: { id: true, phone: true, name: true, sessionVersion: true } });
    if (!admin) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    const customer = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true, name: true, sessionVersion: true } });
    if (!customer) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    if (customer.id === admin.id) {
      await login(admin);
    } else {
      await login(customer, { id: admin.id, phone: admin.phone, name: admin.name, sv: admin.sessionVersion, since: Date.now() });
      logInfo("Admin", `${admin.phone} entrou como o cliente ${customer.id} (${customer.phone}).`);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Admin act as customer", error);
    return NextResponse.json({ error: "Erro ao entrar na conta do cliente." }, { status: 500 });
  }
}
