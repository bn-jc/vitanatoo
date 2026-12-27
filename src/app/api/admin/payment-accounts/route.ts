import { NextResponse } from "next/server";
import { realAccount } from "@/lib/admin-acting";
import { requireAdmin } from "@/lib/admin-auth";
import { formatPhone } from "@/lib/admin-customers";
import { logError } from "@/lib/logger";
import { parsePaymentAccounts } from "@/lib/payment-accounts";
import { getPaymentAccounts, savePaymentAccounts } from "@/lib/payment-accounts-server";
import { getSession } from "@/lib/session";

const NONE = { mpesa: null, emola: null };

/** Where customers send the money for their plan: "Dados de pagamento" in /admin/planos. */
export async function GET(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  try {
    return NextResponse.json({ accounts: (await getPaymentAccounts()) ?? NONE });
  } catch (error) {
    logError("Get payment accounts", error);
    return NextResponse.json({ error: "Erro ao carregar os dados de pagamento." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  const parsed = parsePaymentAccounts(body);
  if (parsed.error !== undefined) return NextResponse.json({ error: parsed.error }, { status: 400 });
  try {
    const session = await getSession();
    await savePaymentAccounts(parsed.accounts, session ? formatPhone(realAccount(session).phone) : "um script (ADMIN_SECRET)");
    return NextResponse.json({ accounts: parsed.accounts });
  } catch (error) {
    logError("Save payment accounts", error);
    return NextResponse.json({ error: "Erro ao guardar os dados de pagamento." }, { status: 500 });
  }
}
