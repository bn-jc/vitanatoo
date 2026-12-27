import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logger";
import { applyOutcome } from "@/lib/plan-payments";
import { isZenofySignature, onlinePaymentsOn, readZenofyEvent } from "@/lib/zenofy";

/**
 * Zenofy's webhook (the URL saved on our product there): a payment made,
 * refunded or charged back. Public, but every call must be signed with
 * ZENOFY_WEBHOOK_SECRET. An error answers 500, so Zenofy tries again.
 */
export async function POST(req: Request) {
  if (!onlinePaymentsOn()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const rawBody = await req.text();
  if (!isZenofySignature(rawBody, req.headers.get("x-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const event = readZenofyEvent(body);
  if (!event) return NextResponse.json({ received: true });
  try {
    const payment = await prisma.planPayment.findUnique({ where: { checkoutId: event.checkoutId } });
    if (!payment) {
      logError("Zenofy webhook", `Pagamento desconhecido: ${event.checkoutId}`);
      return NextResponse.json({ received: true });
    }
    await applyOutcome(payment, event.outcome(payment.amount));
    return NextResponse.json({ received: true });
  } catch (error) {
    logError("Zenofy webhook", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
