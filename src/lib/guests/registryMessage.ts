import { isBirthday } from "@/lib/invitation-types";
import type { Guest, Invitation } from "@/lib/invitations";
import { canReceiveRegistryMessage } from "@/lib/whatsapp-templates";
import { isRegistryRevealed } from "@/lib/registry-reveal";

/**
 * Where the gift-list WhatsApp (vitana_lista_presentes) stands for an
 * invitation, for the Messages tab's gift-list card:
 * - `no-store`: the couple hasn't said which shop holds the list;
 * - `off`: the invitation doesn't show the list;
 * - `not-revealed`: it shows it only from `date`;
 * - `ready`: `pending` can get it now (never sent it, and either confirmed or
 *   already reached, with a phone), `sent` already got it, and `waiting`
 *   haven't answered and haven't had the invitation yet, so they can't yet.
 */
export type RegistrySendState =
  | { kind: "no-store" }
  | { kind: "off" }
  | { kind: "not-revealed"; date: string }
  | { kind: "ready"; pending: Guest[]; sent: number; waiting: number };

/** Whether the guest may get the gift list now (the same rule the server applies). */
export function canGetRegistryMessage(guest: Guest): boolean {
  return !!guest.phone && canReceiveRegistryMessage(guest, guest.lastMessageStatus === "SENT");
}

export function getRegistrySendState(
  inv: Pick<Invitation, "registryStore" | "showRegistry" | "registryRevealDate">,
  guests: Guest[],
  now: Date = new Date(),
): RegistrySendState {
  if (!inv.registryStore?.trim()) return { kind: "no-store" };
  if (!inv.showRegistry) return { kind: "off" };
  if (!isRegistryRevealed(inv, now)) return { kind: "not-revealed", date: inv.registryRevealDate as string };
  return {
    kind: "ready",
    pending: guests.filter((g) => !g.registryNotifiedAt && canGetRegistryMessage(g)),
    sent: guests.filter((g) => g.registryNotifiedAt).length,
    waiting: guests.filter((g) => !g.registryNotifiedAt && g.phone && g.status === "PENDING" && g.lastMessageStatus !== "SENT").length,
  };
}

/** Whether the Messages tab shows the gift-list card: only for couples with a gift list (a birthday has no such message). */
export function showsRegistryCard(inv: Pick<Invitation, "registryStore" | "showRegistry" | "type">): boolean {
  return !isBirthday(inv) && (!!inv.showRegistry || !!inv.registryStore?.trim());
}
