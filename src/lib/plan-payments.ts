import type { PlanPayment } from "@prisma/client";
import { prisma } from "@/lib/db";
import { invitationType } from "@/lib/invitation-types";
import { logError, logInfo } from "@/lib/logger";
import { formatPhoneNumber } from "@/lib/phone";
import { invitedPeople } from "@/lib/plan-limits";
import type { PlanPaymentInfo, PlanPaymentStatus } from "@/lib/plan-payment-info";
import { isPayableOnline, planMisfit, toPlanInfo } from "@/lib/plans";
import { getSiteUrl } from "@/lib/site-url";
import { validateEmail } from "@/lib/validation";
import { createZenofyCheckout, getZenofyOrder, type ZenofyOutcome } from "@/lib/zenofy";

/**
 * A customer paying for their plan online (shared app, with Zenofy set up:
 * src/lib/zenofy.ts). A payment gives the account its plan once Zenofy says
 * it's paid, by its webhook or when we ask (the customer coming back from the
 * payment page), whichever comes first. Only an account with no plan can pay
 * online: changing plans is agreed with us.
 */

export function toPlanPaymentInfo(p: Pick<PlanPayment, "id" | "planName" | "amount" | "status" | "method" | "paidAt" | "grantedAt">): PlanPaymentInfo {
  return {
    id: p.id,
    planName: p.planName,
    amount: p.amount,
    status: p.status as PlanPaymentStatus,
    method: p.method,
    paidAt: p.paidAt?.toISOString() ?? null,
    grantedAt: p.grantedAt?.toISOString() ?? null,
  };
}

/** Whether Zenofy would refuse this customer: it asks for a first and last name, and an email. */
export function lacksPaymentDetails(user: { name: string | null; email: string | null }): boolean {
  return (user.name?.trim().split(/\s+/).filter(Boolean).length ?? 0) < 2 || validateEmail(user.email ?? "", true) !== null;
}

/** A payment that came in but gave no plan, waiting for us: nobody pays again on top of it. */
export function isHeld(p: Pick<PlanPayment, "status" | "grantedAt">): boolean {
  return p.status === "REVIEW" || (p.status === "PAID" && !p.grantedAt);
}

/** What the account has built, for planMisfit(). */
export async function builtInvitations(userId: string) {
  const invitations = await prisma.invitation.findMany({ where: { userId }, select: { id: true, type: true } });
  return Promise.all(invitations.map(async (i) => ({ type: invitationType(i), people: await invitedPeople(i.id) })));
}

/** Records what Zenofy says about a payment. Safe to repeat: only the first time does anything. */
export async function applyOutcome(payment: PlanPayment, outcome: ZenofyOutcome): Promise<void> {
  if (outcome.status === "PENDING") return;
  if (outcome.status === "PAID") {
    const now = new Date();
    const status = outcome.exact ? "PAID" : "REVIEW";
    const granted = await prisma.$transaction(async (tx) => {
      const first = await tx.planPayment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status, paidAt: now, method: outcome.method },
      });
      if (first.count === 0) {
        // Settled already by asking Zenofy, which doesn't say how they paid.
        if (outcome.method) await tx.planPayment.updateMany({ where: { id: payment.id, method: null }, data: { method: outcome.method } });
        return null;
      }
      if (!outcome.exact || !payment.planId) return false;
      // Never over a plan they already have: it may be a better one.
      const given = await tx.user.updateMany({
        where: { id: payment.userId, planId: null },
        data: { planId: payment.planId, planGrantedAt: now },
      });
      if (given.count === 0) return false;
      await tx.planPayment.update({ where: { id: payment.id }, data: { grantedAt: now } });
      return true;
    });
    if (granted === null) return;
    if (granted) logInfo("Plan payment", `${payment.id}: ${payment.planName} pago e ativado (cliente ${payment.userId}).`);
    else logError("Plan payment", `${payment.id}: pago (${status}) mas o plano não foi ativado; ver o cliente ${payment.userId} em /admin.`);
    return;
  }
  // Money given back: the plan it gave goes too, unless /admin has set another since.
  await prisma.$transaction(async (tx) => {
    const first = await tx.planPayment.updateMany({
      where: { id: payment.id, status: { notIn: ["REFUNDED", "CHARGEBACK"] } },
      data: { status: outcome.status },
    });
    if (first.count === 0) return;
    const { grantedAt } = await tx.planPayment.findUniqueOrThrow({ where: { id: payment.id }, select: { grantedAt: true } });
    if (!grantedAt) return;
    await tx.user.updateMany({
      where: { id: payment.userId, planId: payment.planId, planGrantedAt: grantedAt },
      data: { planId: null, planGrantedAt: null },
    });
  });
  logInfo("Plan payment", `${payment.id}: ${outcome.status} (cliente ${payment.userId}).`);
}

/** Asks Zenofy about a payment still pending, and returns it as it is now. Unreachable: as it was. */
export async function refreshPayment(payment: PlanPayment): Promise<PlanPayment> {
  if (payment.status !== "PENDING" || !payment.checkoutId) return payment;
  try {
    const outcome = await getZenofyOrder(payment.checkoutId, payment.amount);
    if (outcome.status === "PENDING") return payment;
    await applyOutcome(payment, outcome);
    return (await prisma.planPayment.findUnique({ where: { id: payment.id } })) ?? payment;
  } catch (error) {
    logError("Refresh plan payment", error);
    return payment;
  }
}

/** How long before a payment page expires we stop sending anyone to it. */
const EXPIRY_MARGIN_MS = 5 * 60_000;

type Started = { url: string } | { paidId: string } | { error: string; status: number };

/** Starts paying for a plan: the payment page to go to, or why not. */
export async function startPlanPayment(userId: string, planId: string): Promise<Started> {
  const [user, planRow] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true, phone: true, planId: true } }),
    prisma.plan.findUnique({ where: { id: planId } }),
  ]);
  if (!user) return { error: "Conta não encontrada.", status: 404 };
  if (user.planId) return { error: "A sua conta já tem um plano. Fale connosco para o mudar.", status: 409 };
  if (!planRow) return { error: "Plano não encontrado.", status: 404 };
  const plan = toPlanInfo(planRow);
  if (!isPayableOnline(plan)) return { error: "Este plano é combinado connosco. Fale connosco para o ativar.", status: 409 };
  const settled = await prisma.planPayment.findMany({ where: { userId, status: { in: ["PAID", "REVIEW"] } }, select: { status: true, grantedAt: true } });
  if (settled.some(isHeld)) return { error: "Já recebemos um pagamento seu e falta acertar o plano. Não volte a pagar: fale connosco.", status: 409 };
  if (lacksPaymentDetails(user)) return { error: "Complete o seu nome (nome e apelido) e o seu e-mail na Conta antes de pagar.", status: 400 };
  const problem = planMisfit(plan, await builtInvitations(userId));
  if (problem) return { error: problem, status: 409 };

  // One they started before: paid already, or the same page still open to pay on.
  const started = await prisma.planPayment.findMany({
    where: { userId, status: "PENDING", checkoutId: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 3,
  });
  const checked = await Promise.all(started.map(refreshPayment));
  const paid = checked.find((p) => p.status !== "PENDING");
  if (paid) return { paidId: paid.id };
  const open = checked.find((p) => p.planId === plan.id && p.amount === plan.price && p.checkoutUrl && p.expiresAt && p.expiresAt.getTime() - Date.now() > EXPIRY_MARGIN_MS);
  if (open?.checkoutUrl) return { url: open.checkoutUrl };

  const payment = await prisma.planPayment.create({ data: { userId, planId: plan.id, planName: plan.name, amount: plan.price } });
  try {
    const page = `${getSiteUrl()}/dashboard/plano`;
    const checkout = await createZenofyCheckout({
      reference: payment.id,
      amount: plan.price,
      description: `Vitana.rsvp: plano ${plan.name}`,
      customer: { name: user.name!.trim(), email: user.email!.trim(), phone: `+${formatPhoneNumber(user.phone)}` },
      successUrl: `${page}?pagamento=${payment.id}`,
      cancelUrl: page,
    });
    await prisma.planPayment.update({
      where: { id: payment.id },
      data: { checkoutId: checkout.id, checkoutUrl: checkout.url, expiresAt: checkout.expiresAt },
    });
    return { url: checkout.url };
  } catch (error) {
    logError("Start plan payment", error);
    // Nobody was sent to pay, so there's nothing to keep.
    await prisma.planPayment.delete({ where: { id: payment.id } }).catch(() => {});
    return { error: "Não foi possível abrir o pagamento. Tente de novo daqui a pouco, ou fale connosco.", status: 502 };
  }
}
