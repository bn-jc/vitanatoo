import type { Invitation, RegistryAccount, RegistryItem } from "@/lib/invitation-model";
import { isRegistryRevealed } from "@/lib/registry-reveal";

/** A gift the owner added and never filled in: guests don't see it. */
export function isBlankGift(item: RegistryItem): boolean {
  return !item.name?.trim() && !item.link?.trim();
}

/** An account with neither a holder nor a number, whatever its type or bank: guests don't see it. */
export function isBlankAccount(account: RegistryAccount): boolean {
  return !account.accountHolder?.trim() && !account.accountNumber?.trim();
}

type RegistryFields = Pick<Invitation, "registryStore" | "registryItems" | "registryAccounts">;

/** Whether the gift list has nothing to show: no shop, and no gift or account filled in. */
export function isRegistryEmpty(inv: RegistryFields): boolean {
  return !inv.registryStore?.trim() && (inv.registryItems ?? []).every(isBlankGift) && (inv.registryAccounts ?? []).every(isBlankAccount);
}

/**
 * Whether the invitation has the gift list section. Before its reveal date it always does: the
 * section only says when the list comes, and a guest's copy has its contents taken out (hideUnrevealedRegistry).
 */
export function showsRegistrySection(inv: RegistryFields & Pick<Invitation, "showRegistry" | "registryRevealDate">): boolean {
  return !!inv.showRegistry && (!isRegistryRevealed(inv) || !isRegistryEmpty(inv));
}

/** A gift's shop link as typed ("www.loja.com"): without https:// it would open inside the invitation's own site. */
export function giftLink(link: string): string {
  const typed = link.trim();
  return /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
}
