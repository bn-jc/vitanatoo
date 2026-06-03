import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyAdmins } from "@/lib/email";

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
  if (!checkRateLimit(ip, "payments", 5)) {
    return NextResponse.json({ error: "Demasiadas tentativas. Aguarde um momento antes de tentar novamente." }, { status: 429 });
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

    const cleanRef = transactionRef.trim().toUpperCase();

    // Check if this transaction reference has already been used by any other invitation
    const duplicateRef = await prisma.payment.findFirst({
      where: {
        transactionRef: cleanRef,
        invitationId: {
          not: invitationId
        }
      }
    });

    if (duplicateRef) {
      return NextResponse.json({ 
        error: "Esta referência de transação já foi utilizada noutro convite." 
      }, { status: 400 });
    }

    // Get tier price from config
    const priceConfig = await prisma.platformConfig.findUnique({ where: { key: `price_${tier}` } });
    const amount = priceConfig ? parseInt(priceConfig.value) : (tier === "tier1" ? 50000 : tier === "tier2" ? 90000 : 150000);

    // Upsert payment (allow resubmit after rejection)
    const payment = existing
      ? await prisma.payment.update({
          where: { invitationId },
          data: { tier, amount, method, payerPhone: payerPhone.trim(), transactionRef: cleanRef, status: "PENDING", adminNote: null }
        })
      : await prisma.payment.create({
          data: { userId: session.user.id, invitationId, tier, amount, method, payerPhone: payerPhone.trim(), transactionRef: cleanRef }
        });

    // Notify administrators asynchronously
    notifyAdmins(
      "Novo Pagamento Submetido 💳",
      `
        <p>Um novo pagamento foi submetido na plataforma e requer a sua **validação manual** para ativar o convite.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 1.5rem 0;">
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563; width: 150px;">Casal / Noivos:</td>
            <td style="padding: 0.5rem 0; color: #1f2937;">${invitation.brideName} & ${invitation.groomName}</td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Plano / Tier:</td>
            <td style="padding: 0.5rem 0; color: #1f2937;"><span class="badge badge-primary">${tier === "tier1" ? "Básico" : tier === "tier2" ? "Standard" : "Premium"}</span></td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Método:</td>
            <td style="padding: 0.5rem 0; color: #1f2937; text-transform: uppercase;">${method}</td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Número Payer:</td>
            <td style="padding: 0.5rem 0; color: #1f2937;">${payerPhone}</td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Referência:</td>
            <td style="padding: 0.5rem 0; font-family: monospace; font-weight: bold; font-size: 1.1rem; color: #be123c;">${transactionRef.trim().toUpperCase()}</td>
          </tr>
          <tr>
            <td style="padding: 0.5rem 0; font-weight: 600; color: #4b5563;">Valor:</td>
            <td style="padding: 0.5rem 0; color: #1f2937; font-weight: 600;">${(amount / 100).toLocaleString("pt-PT")} MZN</td>
          </tr>
        </table>
        <a href="https://vitana.rsvp/dashboard/admin" class="btn">Validar no Painel Admin</a>
      `,
      "ALL"
    ).catch(e => console.error("Failed to dispatch payment email notification:", e));

    return NextResponse.json(payment, { status: 201 });
  } catch (error) {
    console.error("Submit payment error:", error);
    return NextResponse.json({ error: "Erro ao submeter pagamento." }, { status: 500 });
  }
}
