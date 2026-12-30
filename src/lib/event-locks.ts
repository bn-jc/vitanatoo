/**
 * One plan is one event (src/lib/plans.ts), on the shared app: once an
 * invitation has been published its names can't change (we correct a mistake,
 * from /admin's "Entrar como cliente"), nor its date once the event has
 * passed. Otherwise one paid plan could serve a wedding after another. An
 * extra date of an event has fixed names from the start. Invitations from
 * before the free plan (`oldTerms`) keep both open.
 *
 * The invitation's part of the link (`slug`) is fixed once published too, for
 * every one of them: changing it breaks the links guests already have. Only an
 * admin can, in the customer's account or their own.
 *
 * Pure, so the settings page shows the same locks the server enforces.
 */
import type { InstanceMode } from "@/lib/instance-mode";
import { isBirthday } from "@/lib/invitation-types";

export interface LockableEvent {
  type?: string | null;
  brideName?: string | null;
  groomName?: string | null;
  honoreeName?: string | null;
  eventDate?: Date | string | null;
  publishedAt?: Date | string | null;
  extraDateOfId?: string | null;
  oldTerms?: boolean | null;
  status?: string | null;
}

export const NAMES_LOCKED = "Os nomes não se podem mudar depois de publicar o convite. Se houver um erro, fale connosco e corrigimos.";
export const DATE_LOCKED = "A data já passou, por isso já não se pode mudar. Para outro evento, crie um convite novo.";
export const LINK_LOCKED = "O endereço não se pode mudar depois de publicar o convite, porque os links já enviados deixavam de abrir. Se precisar mesmo de o mudar, fale connosco.";

/** Stays so back in draft; those published before `publishedAt` existed only have their status. */
export function linkLocked(mode: InstanceMode, event: LockableEvent): boolean {
  return mode === "platform" && (!!event.publishedAt || event.status === "PUBLISHED");
}

export function namesLocked(mode: InstanceMode, event: LockableEvent): boolean {
  return mode === "platform" && !event.oldTerms && (!!event.publishedAt || !!event.extraDateOfId);
}

export function dateLocked(mode: InstanceMode, event: LockableEvent, now: Date = new Date()): boolean {
  if (mode !== "platform" || event.oldTerms || !event.eventDate) return false;
  return dayOf(event.eventDate) < dayOf(now);
}

/** Why this change isn't allowed, or null. `change` holds only the fields being saved. */
export function lockedChange(mode: InstanceMode, event: LockableEvent, change: Partial<LockableEvent>, now: Date = new Date()): string | null {
  if (namesLocked(mode, event)) {
    const names = isBirthday(event) ? (["honoreeName"] as const) : (["brideName", "groomName"] as const);
    if (names.some((n) => change[n] !== undefined && (change[n] ?? "").trim() !== (event[n] ?? "").trim())) return NAMES_LOCKED;
  }
  if (change.eventDate !== undefined && dateLocked(mode, event, now)) {
    if (!change.eventDate || dayOf(change.eventDate) !== dayOf(event.eventDate!)) return DATE_LOCKED;
  }
  return null;
}

/** The calendar day, as dates are stored: YYYY-MM-DD in UTC. */
function dayOf(date: Date | string): string {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}
