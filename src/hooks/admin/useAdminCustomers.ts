"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AdminCustomer } from "@/lib/admin-customers";

/** /admin's customers: the newest (the route sends up to 500) and how many there are in all. */
export function useAdminCustomers({ onSignedOut }: { onSignedOut: () => void }) {
  const [customers, setCustomers] = useState<AdminCustomer[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const signedOut = useRef(onSignedOut);
  useEffect(() => { signedOut.current = onSignedOut; });

  /** Loads the list again; done once the page shows it. */
  const reload = useCallback(async () => {
    const mine = ++seq.current;
    const res = await fetch("/api/admin/customers", { cache: "no-store" }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (mine !== seq.current) return;
    if (res?.status === 401) return signedOut.current();
    if (!res?.ok) return setError(data?.error ?? "Ocorreu um erro de rede.");
    setError(null);
    setCustomers(data.customers);
    setTotal(data.total);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set once the answer arrives
    void reload();
    const latest = seq;
    return () => { latest.current++; };
  }, [reload]);

  return { customers, total, error, reload };
}
