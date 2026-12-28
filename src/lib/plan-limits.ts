/**
 * What an event may do under its plan (Invitation.planId), on the shared app
 * only (INSTANCE_MODE=platform; a couple's own instance has no plans, so every
 * check here answers null there). An invitation without one is on the free
 * plan: up to FREE_GUEST_LIMIT people, one published at a time per account,
 * sent by the couple from their own WhatsApp (Vitana sends nothing), without
 * tables or the keepsake PDF. With the plan paid for, given in /admin, its
 * limits apply: the type of event and how many people (each guest counts as
 * their party size, `Guest.count`), plus the extra ones paid for
 * (`Invitation.extraGuests`).
 *
 * Each check returns the refusal to show the owner, or null when allowed.
 */
import { prisma } from "@/lib/db";
import { getInstanceMode, isPlatformInstance } from "@/lib/instance-mode";
import { invitationType } from "@/lib/invitation-types";
import { FREE_GUEST_LIMIT, accountPlanCovers, eventGuestLimit, formatMeticais, hasPaidTools, isFreeEvent, planEventProblem } from "@/lib/plans";

/** The error code the routes send with a plan refusal, so the dashboard can show the "choose a plan" contact. */
export const PLAN_REQUIRED = "PLAN_REQUIRED";
export const PLAN_LIMIT = "PLAN_LIMIT";

export const FREE_NO_SEND = "No plano Grátis, envia os convites do seu próprio WhatsApp, em Mensagens. Para a Vitana os enviar por si, escolha um plano.";
export const FREE_NO_TABLES = "As mesas fazem parte dos planos pagos. Fale connosco para ativar um plano.";
export const FREE_NO_KEEPSAKE = "O PDF de recordação faz parte dos planos pagos. Fale connosco para ativar um plano.";
export const FREE_NEEDS_DATE = "Indique a data do evento, em Editar, antes de publicar o convite.";
export const FREE_ONE_AT_A_TIME = "No plano Grátis pode ter um convite publicado de cada vez. Passe o outro a rascunho, ou escolha um plano para este.";

export interface PlanRefusal {
  error: string;
  code: typeof PLAN_REQUIRED | typeof PLAN_LIMIT;
}

export function plansApply(): boolean {
  return isPlatformInstance();
}

/**
 * The account's own plan (User.planId, from before events had theirs) for one
 * more invitation of this kind: its id while it still covers another, else
 * null. A new invitation is given it, so nobody loses what they'd paid for.
 */
export async function accountPlanFor(
  userId: string,
  invitation: { type?: string | null },
  people = 0,
  db: Pick<typeof prisma, "user" | "invitation"> = prisma,
): Promise<string | null> {
  if (!plansApply()) return null;
  const plan = (await db.user.findUnique({ where: { id: userId }, select: { plan: true } }))?.plan;
  if (!plan) return null;
  // Whatever plan they have now: one moved up to a bigger plan still used this one's place.
  const covered = await db.invitation.count({ where: { userId, planId: { not: null } } });
  return accountPlanCovers(plan, { type: invitationType(invitation), people }, covered) ? plan.id : null;
}

/** What a new invitation is created with: the account's plan while it covers it, or nothing (it starts as a draft). */
export async function newInvitationPlan(userId: string, invitation: { type?: string | null }): Promise<{ planId: string; planGrantedAt: Date } | Record<string, never>> {
  const planId = await accountPlanFor(userId, invitation);
  return planId ? { planId, planGrantedAt: new Date() } : {};
}

/** Before publishing an invitation (an existing one: they all start as drafts). */
export async function publishRefusal(
  invitation: { id: string; userId: string; planId?: string | null; type?: string | null; eventDate?: Date | null },
): Promise<PlanRefusal | null> {
  if (!plansApply()) return null;
  const plan = invitation.planId ? await prisma.plan.findUnique({ where: { id: invitation.planId } }) : null;
  if (plan) {
    const problem = planEventProblem(plan, invitationType(invitation));
    return problem ? { error: problem, code: PLAN_LIMIT } : null;
  }
  // Without a date it would never be deleted (src/lib/retention.ts).
  if (!invitation.eventDate) return { error: FREE_NEEDS_DATE, code: PLAN_LIMIT };
  const people = await invitedPeople(invitation.id);
  if (people > FREE_GUEST_LIMIT) {
    return {
      error: `O plano Grátis vai até ${FREE_GUEST_LIMIT} pessoas, e a sua lista tem ${formatMeticais(people)}. Para publicar o convite, retire convidados ou escolha um plano.`,
      code: PLAN_REQUIRED,
    };
  }
  // One whose event has passed doesn't hold the place until it's deleted.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const others = await prisma.invitation.count({
    where: {
      userId: invitation.userId, id: { not: invitation.id }, planId: null, status: "PUBLISHED",
      OR: [{ eventDate: null }, { eventDate: { gte: today } }],
    },
  });
  return others > 0 ? { error: FREE_ONE_AT_A_TIME, code: PLAN_REQUIRED } : null;
}

/** Before Vitana sends one of an invitation's guests a WhatsApp message (by the owner's hand, or an automatic one). */
export function whatsAppSendRefusal(invitation: { planId?: string | null }): PlanRefusal | null {
  return isFreeEvent(getInstanceMode(), invitation) ? { error: FREE_NO_SEND, code: PLAN_REQUIRED } : null;
}

/** Before adding a seating table. */
export function tablesRefusal(invitation: { planId?: string | null; oldTerms?: boolean | null }): PlanRefusal | null {
  return hasPaidTools(getInstanceMode(), invitation) ? null : { error: FREE_NO_TABLES, code: PLAN_REQUIRED };
}

/** Before making the keepsake PDF. */
export function keepsakeRefusal(invitation: { planId?: string | null; oldTerms?: boolean | null }): PlanRefusal | null {
  return hasPaidTools(getInstanceMode(), invitation) ? null : { error: FREE_NO_KEEPSAKE, code: PLAN_REQUIRED };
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
 * changed later) can still shrink. On the free plan the limit starts when
 * the invitation is published: a draft can hold the whole list, to see it
 * before choosing a plan.
 */
export async function guestLimitRefusal(
  invitationId: string,
  people: number,
  excludeGuestIds: string[] = [],
): Promise<PlanRefusal | null> {
  if (!plansApply()) return null;
  const invitation = await prisma.invitation.findUnique({ where: { id: invitationId }, select: { extraGuests: true, plan: true, status: true } });
  const limit = invitation?.plan ? eventGuestLimit(invitation.plan, invitation.extraGuests)
    : invitation?.status === "PUBLISHED" ? FREE_GUEST_LIMIT : null;
  if (limit === null) return null;
  const others = await invitedPeople(invitationId, excludeGuestIds);
  const after = others + people;
  if (after <= limit) return null;
  const before = excludeGuestIds.length ? await invitedPeople(invitationId) : others;
  if (after <= before) return null;
  if (!invitation?.plan) {
    return {
      error: `O plano Grátis vai até ${FREE_GUEST_LIMIT} pessoas, e este convite ficaria com ${formatMeticais(after)}. Para mais convidados, escolha um plano.`,
      code: PLAN_LIMIT,
    };
  }
  return {
    error: `O plano deste convite (${invitation.plan.name}) permite até ${formatMeticais(limit)} pessoas, e ficaria com ${formatMeticais(after)}. Fale connosco para acrescentar pessoas ou mudar de plano.`,
    code: PLAN_LIMIT,
  };
}

/** Before an invitation starts with this many people already (a copy made with its guests). */
export async function peopleLimitRefusal(planId: string | undefined, people: number): Promise<PlanRefusal | null> {
  const plan = planId ? await prisma.plan.findUnique({ where: { id: planId } }) : null;
  if (!plan || plan.guestLimit === null || people <= plan.guestLimit) return null;
  return {
    error: `O seu plano (${plan.name}) permite até ${formatMeticais(plan.guestLimit)} pessoas por convite, e os convidados deste somam ${formatMeticais(people)}. Duplique sem os convidados, ou fale connosco para mudar de plano.`,
    code: PLAN_LIMIT,
  };
}

/**
 * The automatic messages' (/api/cron/*) filter on invitations: on the
 * shared app, only those with a plan, as for sending by hand.
 */
export function withPlanWhere(): { planId?: { not: null } } {
  return plansApply() ? { planId: { not: null } } : {};
}
