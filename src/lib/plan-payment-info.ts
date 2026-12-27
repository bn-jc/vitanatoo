import type { PlanInfo } from "@/lib/plans";

/** Paying for a plan online, as the pages see it (no database here; the server's side is src/lib/plan-payments.ts). */

export type PlanPaymentStatus = "PENDING" | "PAID" | "REFUNDED" | "CHARGEBACK" | "REVIEW";

export interface PlanPaymentInfo {
  id: string;
  planName: string;
  amount: number;
  status: PlanPaymentStatus;
  method: string | null;
  paidAt: string | null;
  /** When it gave the account its plan; null on a paid one means it didn't. */
  grantedAt: string | null;
}

/** A plan to choose on /dashboard/plano. */
export interface PlanOffer extends PlanInfo {
  /** Whether it can be paid online; otherwise it's agreed with us. */
  payable: boolean;
  /** Why it doesn't serve what the account has built, or null. */
  problem: string | null;
}

/** GET /api/payments. */
export interface PlanPage {
  plan: PlanInfo | null;
  offers: PlanOffer[];
  payments: PlanPaymentInfo[];
  /** Whether the account still lacks the full name or email Zenofy asks for. */
  needsDetails: boolean;
  /** Whether a payment of theirs came in without giving a plan: we sort it out before they pay again. */
  held: boolean;
}

const METHODS: Record<string, string> = { mpesa: "M-Pesa", emola: "e-Mola", mkesh: "mKesh", card: "cartão", stripe: "cartão" };

/** "M-Pesa", or null when we don't know it by a name people use. */
export function paymentMethodName(method: string | null): string | null {
  return method ? (METHODS[method.toLowerCase()] ?? null) : null;
}
