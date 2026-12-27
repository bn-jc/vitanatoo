import { formatPhone } from "@/lib/admin-customers";
import { validateMozambicanPhone } from "@/lib/phone";

/** One wallet customers can send money to: its 9 digits, and the name they see when they do. */
export interface PaymentAccount {
  number: string;
  name: string;
}

/**
 * Where a customer on the shared app sends the money for their plan, set in
 * /admin/planos and kept in the database (payment-accounts-server.ts). Shown
 * to an account with no plan (PlanNotice), which then sends us the receipt on
 * WhatsApp, and we give it the plan in /admin. Null: we don't take that one.
 */
export interface PaymentAccounts {
  mpesa: PaymentAccount | null;
  emola: PaymentAccount | null;
}

/** Each wallet belongs to one network, so a number of another is a typo or the two swapped. */
export const WALLETS = [
  { key: "mpesa", label: "M-Pesa", prefixes: ["84", "85"] },
  { key: "emola", label: "e-Mola", prefixes: ["86", "87"] },
] as const satisfies readonly { key: keyof PaymentAccounts; label: string; prefixes: readonly string[] }[];

const NAME_MAX = 60;

type Parsed = { accounts: PaymentAccounts; error?: undefined } | { error: string };

/** Checks what the admin typed, or what's stored. A wallet left blank is one we don't take. */
export function parsePaymentAccounts(input: unknown): Parsed {
  const given = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const accounts: PaymentAccounts = { mpesa: null, emola: null };
  for (const { key, label, prefixes } of WALLETS) {
    const wallet = (given[key] && typeof given[key] === "object" ? given[key] : {}) as Record<string, unknown>;
    const number = typeof wallet.number === "string" ? wallet.number.trim() : "";
    const name = typeof wallet.name === "string" ? wallet.name.replace(/\s+/g, " ").trim() : "";
    if (!number && !name) continue;
    if (!number) return { error: `Falta o número ${label}.` };
    const phone = validateMozambicanPhone(number);
    if (!phone.valid) return { error: `Número ${label}: ${phone.error}` };
    if (!prefixes.some((p) => phone.cleanPhone.startsWith(p))) return { error: `Um número ${label} começa por ${prefixes.join(" ou ")}.` };
    if (!name) return { error: `Falta o nome da conta ${label}: é o que o cliente confirma antes de enviar.` };
    if (name.length > NAME_MAX) return { error: `O nome da conta ${label} é demasiado longo.` };
    accounts[key] = { number: phone.cleanPhone, name };
  }
  return { accounts };
}

/** "M-Pesa: 84 000 0000, em nome de Ana Silva", one per wallet we take. */
export function paymentAccountLines(accounts: PaymentAccounts): string[] {
  return WALLETS.flatMap(({ key, label }) => {
    const account = accounts[key];
    return account ? [`${label}: ${formatPhone(account.number)}, em nome de ${account.name}`] : [];
  });
}
