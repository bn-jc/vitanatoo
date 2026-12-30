import type { RegistryAccount, RegistryItem } from "@/lib/invitation-model";

/** A gift the owner added and never filled in: guests don't see it. */
export function isBlankGift(item: RegistryItem): boolean {
  return !item.name?.trim() && !item.link?.trim();
}

/** An account with neither a holder nor a number, whatever its type or bank: guests don't see it. */
export function isBlankAccount(account: RegistryAccount): boolean {
  return !account.accountHolder?.trim() && !account.accountNumber?.trim();
}
