import { validateMozambicanPhone } from "@/lib/phone";

/**
 * Where a customer on the shared app sends the money for their plan, from
 * PAY_MPESA_NUMBER, PAY_EMOLA_NUMBER and PAY_ACCOUNT_NAME: shown to an account
 * with no plan (PlanNotice), which then sends us the receipt on WhatsApp, and
 * we give it the plan in /admin.
 */
export interface PaymentAccounts {
  /** 9 digits, or null when we don't take it. */
  mpesa: string | null;
  emola: string | null;
  /** Whose name the customer sees when they send it. */
  name: string | null;
}

/** Each wallet belongs to one network, so a number of another is a typo or the two swapped. */
const PREFIXES = { mpesa: ["84", "85"], emola: ["86", "87"] };

function walletNumber(value: string | undefined, wallet: keyof typeof PREFIXES): string | null {
  const phone = validateMozambicanPhone(value ?? "");
  return phone.valid && PREFIXES[wallet].some((p) => phone.cleanPhone.startsWith(p)) ? phone.cleanPhone : null;
}

/** Null with no usable number: better none than one money could go astray to. Server-only. */
export function getPaymentAccounts(): PaymentAccounts | null {
  const mpesa = walletNumber(process.env.PAY_MPESA_NUMBER, "mpesa");
  const emola = walletNumber(process.env.PAY_EMOLA_NUMBER, "emola");
  if (!mpesa && !emola) return null;
  return { mpesa, emola, name: process.env.PAY_ACCOUNT_NAME?.trim() || null };
}
