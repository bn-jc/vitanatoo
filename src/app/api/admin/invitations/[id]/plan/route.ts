import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { describeEventPlan, parseEventPlan, setEventPlan } from "@/lib/event-plan";
import { logError, logInfo } from "@/lib/logger";

/**
 * Gives an event its plan, from /admin: `{ planId, extraGuests }` (planId null
 * takes it away), or `{ extraDateOfId }` when it's a paid extra date of another
 * of the customer's invitations. See src/lib/event-plan.ts.
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const refused = await requireAdmin(req);
  if (refused) return refused;
  const { id } = await params;
  const input = parseEventPlan(await req.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "Escolha um plano e quantas pessoas a mais." }, { status: 400 });
  try {
    const result = await setEventPlan(id, input);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    logInfo("Admin", `Convite ${id}: ${describeEventPlan(input)}.`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError("Set event plan", error);
    return NextResponse.json({ error: "Erro ao guardar o plano." }, { status: 500 });
  }
}
