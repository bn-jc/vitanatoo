import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PlanChooser from "@/components/dashboard/plan/PlanChooser";
import { authPath } from "@/lib/safe-next-path";
import { getSession } from "@/lib/session";
import { onlinePaymentsOn } from "@/lib/zenofy";

export const metadata: Metadata = { title: "Plano", robots: { index: false, follow: false } };

/** Choosing and paying for a plan, where customers can pay online (src/lib/zenofy.ts). `?pagamento=` is a payment they're back from. */
export default async function PlanPage({ searchParams }: { searchParams: Promise<{ pagamento?: string | string[] }> }) {
  if (!onlinePaymentsOn()) notFound();
  const { pagamento } = await searchParams;
  const paymentId = typeof pagamento === "string" && pagamento ? pagamento : null;
  if (!(await getSession())) {
    redirect(authPath("/login", `/dashboard/plano${paymentId ? `?pagamento=${encodeURIComponent(paymentId)}` : ""}`));
  }
  return <PlanChooser key={paymentId} paymentId={paymentId} />;
}
