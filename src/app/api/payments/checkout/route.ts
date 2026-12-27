import { NextResponse } from "next/server";
import { requireSession } from "@/lib/apiAuth";
import { logError } from "@/lib/logger";
import { startPlanPayment } from "@/lib/plan-payments";
import { checkRateLimit } from "@/lib/rate-limit";
import { onlinePaymentsOn } from "@/lib/zenofy";

/**
 * Starts paying online for a plan (`{ planId }`), for the logged-in account:
 * answers `{ url }`, the payment page to go to, or `{ paidId }` when a payment
 * they'd started turns out to be paid. A 404 where online payment is off.
 */
export async function POST(req: Request) {
  if (!onlinePaymentsOn()) return NextResponse.json({ error: "Não encontrado." }, { status: 404 });
  const { session, response } = await requireSession();
  if (response) return response;
  if (!checkRateLimit(session.user.id, "plan_checkout", 10, 60 * 1000)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarde um minuto." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  if (typeof body?.planId !== "string" || !body.planId) return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
  try {
    const result = await startPlanPayment(session.user.id, body.planId);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json(result);
  } catch (error) {
    logError("Plan checkout", error);
    return NextResponse.json({ error: "Erro ao abrir o pagamento." }, { status: 500 });
  }
}
