/**
 * Giving an event its plan from /admin, once it's paid (src/lib/plan-limits.ts
 * applies it). An event's extra dates (e.g. the lobolo and the Sunday of the
 * same wedding) are invitations of their own: each gets a copy of the main
 * one's plan and extra people, and changes with it.
 */
import { prisma } from "@/lib/db";
import { invitationType } from "@/lib/invitation-types";
import { invitedPeople } from "@/lib/plan-limits";
import { eventGuestLimit, extraDateProblem, formatMeticais, MAX_EXTRA_GUESTS, peopleOverPlan, planEventProblem } from "@/lib/plans";

export type EventPlanInput = { extraDateOfId: string } | { planId: string | null; extraGuests: number };
export type EventPlanResult = { ok: true } | { ok: false; status: number; error: string };
const refuse = (status: number, error: string): EventPlanResult => ({ ok: false, status, error });

/** Reads the request's body, or null when it isn't one. */
export function parseEventPlan(body: unknown): EventPlanInput | null {
  if (!body || typeof body !== "object") return null;
  const { planId, extraGuests = 0, extraDateOfId } = body as Record<string, unknown>;
  if (typeof extraDateOfId === "string" && extraDateOfId) return { extraDateOfId };
  if (planId !== null && (typeof planId !== "string" || !planId)) return null;
  if (typeof extraGuests !== "number" || !Number.isInteger(extraGuests) || extraGuests < 0 || extraGuests > MAX_EXTRA_GUESTS) return null;
  return { planId, extraGuests };
}

export async function setEventPlan(invitationId: string, input: EventPlanInput): Promise<EventPlanResult> {
  const inv = await prisma.invitation.findUnique({ where: { id: invitationId }, include: { extraDates: true } });
  if (!inv) return refuse(404, "Convite não encontrado.");

  if ("extraDateOfId" in input) {
    const main = await prisma.invitation.findUnique({ where: { id: input.extraDateOfId }, include: { plan: true } });
    if (!main || main.userId !== inv.userId) return refuse(404, "O convite principal não está nesta conta.");
    const problem = extraDateProblem(main, inv, inv.extraDates.length > 0);
    if (problem) return refuse(409, problem);
    if (!main.plan) return refuse(409, "Dê primeiro um plano ao convite principal.");
    const over = peopleOverPlan(eventGuestLimit(main.plan, main.extraGuests), await invitedPeople(inv.id));
    if (over) return refuse(409, over);
    await prisma.invitation.update({
      where: { id: inv.id },
      data: { planId: main.planId, extraGuests: main.extraGuests, extraDateOfId: main.id, planGrantedAt: new Date(), deletionWarnedAt: null },
    });
    return { ok: true };
  }

  // One not paid for yet (its owner added the day) keeps waiting for its own.
  const dates = [inv, ...inv.extraDates.filter((d) => d.planId)];
  const ids = dates.map((d) => d.id);
  if (!input.planId) {
    // The whole event's: its other dates were paid for with it.
    await prisma.invitation.updateMany({ where: { id: { in: ids } }, data: { planId: null, planGrantedAt: null, extraGuests: 0, extraDateOfId: null } });
    return { ok: true };
  }

  const plan = await prisma.plan.findUnique({ where: { id: input.planId } });
  if (!plan) return refuse(404, "Plano não encontrado.");
  const wrongType = planEventProblem(plan, invitationType(inv));
  if (wrongType) return refuse(409, wrongType);
  const extraGuests = plan.guestLimit === null ? 0 : input.extraGuests;
  const limit = eventGuestLimit(plan, extraGuests);
  for (const date of dates) {
    const over = peopleOverPlan(limit, await invitedPeople(date.id));
    if (over) return refuse(409, date.id === inv.id ? over : `Na outra data, "${date.title}": ${over}`);
  }
  await prisma.$transaction([
    prisma.invitation.updateMany({
      where: { id: { in: ids } },
      data: { planId: plan.id, extraGuests, ...(plan.id === inv.planId ? {} : { planGrantedAt: new Date(), deletionWarnedAt: null }) },
    }),
    // Given a plan of its own, it's no longer another event's extra date.
    prisma.invitation.update({ where: { id: inv.id }, data: { extraDateOfId: null } }),
  ]);
  return { ok: true };
}

/** For the server's log: what an event was given. */
export function describeEventPlan(input: EventPlanInput): string {
  if ("extraDateOfId" in input) return `outra data de ${input.extraDateOfId}`;
  return input.planId ? `plano ${input.planId}${input.extraGuests ? `, mais ${formatMeticais(input.extraGuests)} pessoas` : ""}` : "sem plano";
}
