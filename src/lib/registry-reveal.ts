import type { Invitation } from "@/lib/invitations";

/**
 * Whether the gift registry's contents (accounts and items) may be shown yet.
 * No registryRevealDate means "show immediately", same as seatingRevealDate.
 */
export function isRegistryRevealed(inv: Pick<Invitation, "registryRevealDate">, now: Date = new Date()): boolean {
  return !inv.registryRevealDate || now >= new Date(inv.registryRevealDate);
}

/**
 * Strips the registry's accounts and items from an invitation sent to a
 * guest before its reveal date, so they can't be read from the page data or
 * the public API ahead of time. The owner still gets the full invitation.
 */
export function hideUnrevealedRegistry(inv: Invitation, isOwner: boolean, now: Date = new Date()): Invitation {
  if (isOwner || isRegistryRevealed(inv, now)) return inv;
  return { ...inv, registryItems: [], registryAccounts: [] };
}
