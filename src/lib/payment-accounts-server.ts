import { prisma } from "@/lib/db";
import { adminPhones } from "@/lib/admin-phones";
import { sendEmail } from "@/lib/email";
import { getSalesContact } from "@/lib/instance-mode";
import { logError } from "@/lib/logger";
import { parsePaymentAccounts, paymentAccountLines, type PaymentAccounts } from "@/lib/payment-accounts";

const KEY = "payment.accounts";

/** Where customers send the money, or null when no number is set. */
export async function getPaymentAccounts(): Promise<PaymentAccounts | null> {
  const row = await prisma.platformConfig.findUnique({ where: { key: KEY } });
  if (!row) return null;
  let stored: unknown = null;
  try { stored = JSON.parse(row.value); } catch { /* unreadable: none */ }
  const parsed = parsePaymentAccounts(stored);
  return parsed.error === undefined && (parsed.accounts.mpesa || parsed.accounts.emola) ? parsed.accounts : null;
}

/** Saves the accounts, telling us by email when they changed: whoever changes them decides where the money goes. */
export async function savePaymentAccounts(accounts: PaymentAccounts, changedBy: string): Promise<void> {
  const before = await getPaymentAccounts();
  const value = JSON.stringify(accounts);
  await prisma.platformConfig.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
  if (value === JSON.stringify(before ?? { mpesa: null, emola: null })) return;
  // Saved already: a failed email mustn't look like a failed save.
  await alertChange(before, accounts, changedBy).catch((error) => logError("Payment accounts alert", error));
}

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** To every admin account's email and SALES_EMAIL, so a change by one is seen by the others. */
async function alertChange(before: PaymentAccounts | null, after: PaymentAccounts, changedBy: string): Promise<void> {
  const admins = await prisma.user.findMany({ where: { phone: { in: adminPhones() } }, select: { email: true } });
  const to = [...new Set([...admins.map((a) => a.email), getSalesContact().email].flatMap((e) => (e ? [e.trim().toLowerCase()] : [])))];
  const list = (accounts: PaymentAccounts | null) => {
    const lines = accounts ? paymentAccountLines(accounts) : [];
    return lines.length ? lines.map(escape).join("<br>") : "Nenhum número";
  };
  const body = `<p>Os números para onde os clientes enviam o dinheiro foram alterados por ${escape(changedBy)}.</p>
<p><strong>Agora</strong><br>${list(after)}</p>
<p><strong>Antes</strong><br>${list(before)}</p>
<p>Se não foi um de vocês, corrija já em Planos, na administração.</p>`;
  await Promise.all(to.map((email) => sendEmail({ to: email, subject: "Vitana: dados de pagamento alterados", body })));
}
