/**
 * What an account may do under its plan, on the shared app only
 * (INSTANCE_MODE=platform; a couple's own instance has no plans, so every
 * check here answers null there). An account with no plan yet can build an
 * invitation and add guests, but not publish it or send WhatsApp messages,
 * until we give it the plan it paid for in /admin. With a plan, its limits
 * apply: the type of event, how many invitations, how many people per
 * invitation (each guest counts as their party size, `Guest.count`).
 *
 * Each check returns the refusal to show the owner, or null when allowed.
 */
import type { Plan } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isPlatformInstance } from "@/lib/instance-mode";
import { invitationType } from "@/lib/invitation-types";
import { formatMeticais } from "@/lib/plans";
import { onlinePaymentsOn } from "@/lib/zenofy";

/** The error code the routes send with a plan refusal, so the dashboard can show the "choose a plan" contact. */
export const PLAN_REQUIRED = "PLAN_REQUIRED";
export const PLAN_LIMIT = "PLAN_LIMIT";

export const NO_PLAN_PUBLISH = "Para publicar o convite, precisa de um plano. Fale connosco para o ativar.";
export const NO_PLAN_SEND = "Para enviar mensagens aos convidados, precisa de um plano. Fale connosco para o ativar.";

const PAY_ONLINE = "Escolha o seu no início do painel.";
/** The refusal of an account with no plan: where to pay for one online, when that's on, or to talk to us. */
function noPlanError(message: string): string {
  return onlinePaymentsOn() ? message.replace("Fale connosco para o ativar.", PAY_ONLINE) : message;
}

export interface PlanRefusal {
  error: string;
  code: typeof PLAN_REQUIRED | typeof PLAN_LIMIT;
}

export function plansApply(): boolean {
  return isPlatformInstance();
}

/** The account's plan; undefined off the shared app (no plans there), null with none yet. */
export async function accountPlan(userId: string): Promise<Plan | null | undefined> {
  if (!plansApply()) return undefined;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { plan: true } });
  return user?.plan ?? null;
}

const typeOnly = (type: string) => (type === "birthday" ? "só para aniversários" : "só para casamentos");

/** Before creating (or copying) an invitation of `type`. Without a plan it may still be built, as a draft. */
export async function invitationCreationRefusal(userId: string, type: string | null | undefined): Promise<PlanRefusal | null> {
  const plan = await accountPlan(userId);
  if (!plan) return null;
  if (plan.eventType && plan.eventType !== invitationType({ type })) {
    return { error: `O seu plano (${plan.name}) é ${typeOnly(plan.eventType)}.`, code: PLAN_LIMIT };
  }
  if (plan.invitationLimit !== null) {
    const owned = await prisma.invitation.count({ where: { userId } });
    if (owned >= plan.invitationLimit) {
      const allows = plan.invitationLimit === 1 ? "1 convite" : `${plan.invitationLimit} convites`;
      return { error: `O seu plano (${plan.name}) permite ${allows}. Fale connosco para mudar de plano.`, code: PLAN_LIMIT };
    }
  }
  return null;
}

/** Before publishing an invitation. */
export async function publishRefusal(userId: string, invitation: { type?: string | null }): Promise<PlanRefusal | null> {
  const plan = await accountPlan(userId);
  if (plan === undefined) return null;
  if (plan === null) return { error: noPlanError(NO_PLAN_PUBLISH), code: PLAN_REQUIRED };
  if (plan.eventType && plan.eventType !== invitationType(invitation)) {
    return { error: `O seu plano (${plan.name}) é ${typeOnly(plan.eventType)}.`, code: PLAN_LIMIT };
  }
  return null;
}

/** Before the owner sends a guest a WhatsApp message (or an automatic one goes out). */
export async function whatsAppSendRefusal(userId: string): Promise<PlanRefusal | null> {
  const plan = await accountPlan(userId);
  if (plan === null) return { error: noPlanError(NO_PLAN_SEND), code: PLAN_REQUIRED };
  return null;
}

/** How many people an invitation's guests add up to (each guest's party size). */
export async function invitedPeople(invitationId: string, excludeGuestIds: string[] = []): Promise<number> {
  const sum = await prisma.guest.aggregate({
    where: { invitationId, ...(excludeGuestIds.length ? { id: { notIn: excludeGuestIds } } : {}) },
    _sum: { count: true },
  });
  return sum._sum.count ?? 0;
}

/**
 * Before guests are added or their party sizes change: `people` is how many
 * the changed guests will add up to, and `excludeGuestIds` the guests being
 * changed (their current size doesn't count twice). Only a change that goes
 * over the limit is refused, so an invitation already over it (a plan
 * changed later) can still shrink.
 */
export async function guestLimitRefusal(
  userId: string,
  invitationId: string,
  people: number,
  excludeGuestIds: string[] = [],
): Promise<PlanRefusal | null> {
  const plan = await accountPlan(userId);
  if (!plan || plan.guestLimit === null) return null;
  const others = await invitedPeople(invitationId, excludeGuestIds);
  const after = others + people;
  if (after <= plan.guestLimit) return null;
  const before = excludeGuestIds.length ? await invitedPeople(invitationId) : others;
  if (after <= before) return null;
  return {
    error: `O seu plano (${plan.name}) permite até ${formatMeticais(plan.guestLimit)} pessoas por convite, e este ficaria com ${formatMeticais(after)}. Fale connosco para mudar de plano.`,
    code: PLAN_LIMIT,
  };
}

/**
 * The automatic messages' (/api/cron/*) filter on invitations: on the
 * shared app, only those of accounts with a plan, as for sending by hand.
 */
export function withPlanWhere(): { user?: { planId: { not: null } } } {
  return plansApply() ? { user: { planId: { not: null } } } : {};
}
