import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { issueCode } from "@/lib/login-code";
import { OTP_EXPIRY_MS } from "@/lib/otp";
import { logError, logInfo } from "@/lib/logger";

/**
 * TEMPORARY: remove once Meta approves `vitana_codigo` (with admin-auth.ts).
 *
 * A login code for a customer, shown to us in /admin to hand over by phone
 * or our own WhatsApp, while the app can't send codes by WhatsApp yet. The
 * same code as WhatsApp would send (6 digits, valid 5 minutes, works once,
 * stored hashed), made fresh each time: an earlier one stops working. The
 * customer types it at /login after "Já tenho um código". Logged without
 * the code.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  try {
    const { id } = await params;
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, phone: true, handle: true } });
    if (!user) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
    const issued = await issueCode(user.phone, { ignoreCooldown: true });
    if (!issued.ok) return NextResponse.json({ error: issued.error }, { status: issued.status });
    logInfo("Admin login code", `Issued for ${user.handle ?? user.id}`);
    return NextResponse.json({ code: issued.code, phone: user.phone, expiresInMinutes: OTP_EXPIRY_MS / 60000 });
  } catch (error) {
    logError("Admin login code", error);
    return NextResponse.json({ error: "Erro ao gerar o código." }, { status: 500 });
  }
}
