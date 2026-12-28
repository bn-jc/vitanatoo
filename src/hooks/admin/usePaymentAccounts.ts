"use client";
import { useEffect, useState } from "react";
import { formatPhone } from "@/lib/admin-customers";
import type { PaymentAccounts } from "@/lib/payment-accounts";

/** The form's fields, as typed. */
export type PaymentAccountsDraft = Record<keyof PaymentAccounts, { number: string; name: string }>;

const toDraft = (a: PaymentAccounts): PaymentAccountsDraft => ({
  mpesa: { number: a.mpesa ? formatPhone(a.mpesa.number) : "", name: a.mpesa?.name ?? "" },
  emola: { number: a.emola ? formatPhone(a.emola.number) : "", name: a.emola?.name ?? "" },
});

async function call(init?: RequestInit): Promise<{ accounts?: PaymentAccounts; error?: string }> {
  const res = await fetch("/api/admin/payment-accounts", { cache: "no-store", ...init }).catch(() => null);
  if (!res) return { error: "Ocorreu um erro de rede." };
  const data = await res.json().catch(() => ({}));
  return res.ok ? data : { error: data.error ?? "Ocorreu um erro." };
}

/** "Dados de pagamento" in /admin/planos. They only show until "Alterar" (edit), which needs what's saved to have loaded, so it can't be saved over unseen. */
export function usePaymentAccounts() {
  /** What customers see now. */
  const [stored, setStored] = useState<PaymentAccounts | null>(null);
  /** What's typed; null while the numbers only show. */
  const [draft, setDraft] = useState<PaymentAccountsDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let current = true;
    void call().then((result) => {
      if (!current) return;
      if (result.accounts) setStored(result.accounts);
      else setError(result.error ?? null);
    });
    return () => { current = false; };
  }, []);

  const change = (wallet: keyof PaymentAccounts, field: "number" | "name", value: string) => {
    setSaved(false);
    setDraft((d) => d && { ...d, [wallet]: { ...d[wallet], [field]: value } });
  };

  const edit = () => { setSaved(false); setError(null); if (stored) setDraft(toDraft(stored)); };
  const cancel = () => { setError(null); setDraft(null); };

  const save = async () => {
    setSaving(true);
    const result = await call({ method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(draft) });
    if (result.accounts) { setStored(result.accounts); setDraft(null); }
    setError(result.error ?? null);
    setSaved(!!result.accounts);
    setSaving(false);
  };

  return { stored, draft, error, setError, saving, saved, edit, cancel, change, save };
}
