"use client";
import { useState } from "react";

const DONE = {
  POST: "Número adicionado. Já entra com um código por WhatsApp.",
  PUT: "Número principal mudado.",
  DELETE: "Número retirado.",
} as const;

/** Adding, taking off and making main the other numbers that log in to a customer's account, from /admin. */
export function useCustomerPhones(customerId: string, onChanged: () => Promise<void>) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const clear = () => { setError(null); setDone(null); };

  const send = async (method: keyof typeof DONE, phone: string): Promise<boolean> => {
    setSaving(true);
    clear();
    const res = await fetch(`/api/admin/customers/${customerId}/phones`, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ phone }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok) {
      await onChanged();
      setDone(DONE[method]);
    } else {
      setError(data?.error ?? "Ocorreu um erro de rede.");
    }
    setSaving(false);
    return !!res?.ok;
  };

  return {
    saving,
    error,
    done,
    clear,
    /** Shows why what was typed can't be sent. */
    refuse: (problem: string) => { setDone(null); setError(problem); },
    add: (phone: string) => send("POST", phone),
    /** Makes an added number the account's own; the one it had stays as an added one. */
    makeMain: (phone: string) => send("PUT", phone),
    remove: (phone: string) => send("DELETE", phone),
  };
}
