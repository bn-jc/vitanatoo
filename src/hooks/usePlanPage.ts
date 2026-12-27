"use client";
import { useCallback, useEffect, useState } from "react";
import type { PlanPage, PlanPaymentInfo } from "@/lib/plan-payment-info";

const POLL_MS = 3000;
/** About a minute: M-Pesa and e-Mola confirm within seconds, the webhook may take a little longer. */
const POLLS = 20;

const problemOf = async (res: Response | null, fallback: string): Promise<string> =>
  ((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? fallback;

/**
 * /dashboard/plano: the plans on offer, starting to pay for one, and, back
 * from the payment page (`paymentId`), waiting for that payment to be
 * confirmed. `waiting` ends with the payment settled, or still pending after
 * a minute (it's then confirmed whenever Zenofy says so).
 */
export function usePlanPage(paymentId: string | null) {
  const [page, setPage] = useState<PlanPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [payment, setPayment] = useState<PlanPaymentInfo | null>(null);
  const [waiting, setWaiting] = useState(paymentId !== null);
  const [paying, setPaying] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/payments", { cache: "no-store" }).catch(() => null);
    if (res?.ok) return { page: (await res.json()) as PlanPage };
    return { error: await problemOf(res, "Não foi possível carregar os planos. Verifique a ligação e tente de novo.") };
  }, []);

  useEffect(() => {
    let current = true;
    void load().then((result) => {
      if (!current) return;
      if (result.page) setPage(result.page);
      else setError(result.error);
    });
    return () => { current = false; };
  }, [load]);

  useEffect(() => {
    if (!paymentId) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = async (left: number) => {
      const res = await fetch(`/api/payments/${encodeURIComponent(paymentId)}`, { cache: "no-store" }).catch(() => null);
      const found = res?.ok ? ((await res.json()) as { payment: PlanPaymentInfo }).payment : null;
      if (!current) return;
      if (found) setPayment(found);
      if (found && found.status !== "PENDING") {
        const fresh = await load();
        if (!current) return;
        if (fresh.page) setPage(fresh.page);
        setWaiting(false);
      } else if (left <= 1 || (res && !res.ok && res.status < 500)) {
        setWaiting(false);
      } else {
        timer = setTimeout(() => void check(left - 1), POLL_MS);
      }
    };
    void check(POLLS);
    return () => { current = false; clearTimeout(timer); };
  }, [paymentId, load]);

  // Coming back with the browser's back button may restore this page as it was left.
  useEffect(() => {
    const restored = (e: PageTransitionEvent) => { if (e.persisted) setPaying(null); };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  /** Goes to the payment page for a plan. */
  const pay = async (planId: string) => {
    setPaying(planId);
    setError(null);
    const res = await fetch("/api/payments/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ planId }),
    }).catch(() => null);
    if (res?.ok) {
      const { url, paidId } = (await res.json()) as { url?: string; paidId?: string };
      window.location.assign(url ?? `/dashboard/plano?pagamento=${paidId}`);
      return;
    }
    setError(await problemOf(res, "Não foi possível abrir o pagamento. Verifique a ligação e tente de novo."));
    setPaying(null);
  };

  return { page, error, payment, waiting, paying, pay };
}
