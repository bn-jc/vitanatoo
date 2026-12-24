"use client";
import { useState } from "react";

/** Adding, taking off and making main the other numbers that log in to a customer's account, from /admin. */
export function useCustomerPhones(customerId: string, onChanged: () => void) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (method: "POST" | "PUT" | "DELETE", phone: string): Promise<boolean> => {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/customers/${customerId}/phones`, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ phone }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setSaving(false);
    if (!res?.ok) {
      setError(data?.error ?? "Ocorreu um erro de rede.");
      return false;
    }
    onChanged();
    return true;
  };

  return {
    saving,
    error,
    clearError: () => setError(null),
    add: (phone: string) => send("POST", phone),
    /** Makes an added number the account's own; the one it had stays as an added one. */
    makeMain: (phone: string) => send("PUT", phone),
    remove: (phone: string) => send("DELETE", phone),
  };
}
