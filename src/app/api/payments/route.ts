import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { checkRateLimit } from "@/lib/rate-limit";

// GET /api/payments?invitationId=xxx — returns the payment for a given invitation
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const invitationId = req.nextUrl.searchParams.get("invitationId");
  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  try {
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payment = await prisma.payment.findUnique({ where: { invitationId } });
    return NextResponse.json(payment);
  } catch (error) {
    console.error("Get payment error:", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

// POST /api/payments — couple submits a payment
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarde." }, { status: 429 });
  }

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);
    const { invitationId, tier, method, payerPhone, transactionRef } = data;

    // Validate fields
    if (!invitationId || !tier || !method || !payerPhone || !transactionRef) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios." }, { status: 400 });
    }
    if (!["tier1", "tier2", "tier3"].includes(tier)) {
      return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
    }
    if (!["mpesa", "emola", "mkesh"].includes(method)) {
      return NextResponse.json({ error: "Método de pagamento inválido." }, { status: 400 });
    }
    if (transactionRef.trim().length < 6) {
      return NextResponse.json({ error: "A referência deve ter pelo menos 6 caracteres." }, { status: 400 });
    }

    // Verify invitation ownership
    const invitation = await prisma.invitation.findUnique({ where: { id: invitationId } });
    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (invitation.isPaid) {
      return NextResponse.json({ error: "Este convite já está activado." }, { status: 400 });
    }

    // Check for existing pending payment
    const existing = await prisma.payment.findUnique({ where: { invitationId } });
    if (existing && existing.status === "PENDING") {
      return NextResponse.json({ error: "Já existe um pagamento pendente para este convite." }, { status: 400 });
    }

    // Get tier price from config
    const priceConfig = await prisma.platformConfig.findUnique({ where: { key: `price_${tier}` } });
    const amount = priceConfig ? parseInt(priceConfig.value) : (tier === "tier1" ? 50000 : tier === "tier2" ? 90000 : 150000);

    // Upsert payment (allow resubmit after rejection)
    const payment = existing
      ? await prisma.payment.update({
          where: { invitationId },
          data: { tier, amount, method, payerPhone: payerPhone.trim(), transactionRef: transactionRef.trim().toUpperCase(), status: "PENDING", adminNote: null }
        })
      : await prisma.payment.create({
          data: { userId: session.user.id, invitationId, tier, amount, method, payerPhone: payerPhone.trim(), transactionRef: transactionRef.trim().toUpperCase() }
        });

    return NextResponse.json(payment, { status: 201 });
  } catch (error) {
    console.error("Submit payment error:", error);
    return NextResponse.json({ error: "Erro ao submeter pagamento." }, { status: 500 });
  }
}
