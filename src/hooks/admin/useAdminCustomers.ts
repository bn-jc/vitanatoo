"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CUSTOMERS_STEP, EVERY_CUSTOMER, type AdminCustomer, type CustomerFilter, type CustomerQuery } from "@/lib/admin-customers";

/** How long after the last key a search is sent. */
export const SEARCH_DELAY = 250;

export interface CustomerPage {
  customers: AdminCustomer[];
  /** Every customer there is, whatever the search. */
  total: number;
  /** How many the search and filters find: the page may show fewer. */
  matching: number;
  /** How many the search finds under each filter. */
  counts: Record<CustomerFilter, number>;
}

/** The customers a query finds, or the error to show. */
export async function fetchCustomers(query: CustomerQuery, options: { take: number; keep?: string | null; not?: string }): Promise<{ page: CustomerPage } | { error: string; status?: number }> {
  const params = new URLSearchParams({ q: query.search, filter: query.filter, plan: query.plan, sort: query.sort, take: String(options.take) });
  if (options.keep) params.set("keep", options.keep);
  if (options.not) params.set("not", options.not);
  const res = await fetch(`/api/admin/customers?${params}`, { cache: "no-store" }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) return { error: data?.error ?? "Ocorreu um erro de rede.", status: res?.status };
  return { page: data };
}

/** /admin's customers: the first ones the search, filters and order find, and more when asked. */
export function useAdminCustomers({ onSignedOut }: { onSignedOut: () => void }) {
  const [page, setPage] = useState<CustomerPage | null>(null);
  const [query, setQuery] = useState<CustomerQuery>(EVERY_CUSTOMER);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // What the next request asks for, whichever render started it.
  const asked = useRef<{ query: CustomerQuery; take: number; keep: string | null }>({ query: EVERY_CUSTOMER, take: CUSTOMERS_STEP, keep: null });
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const signedOut = useRef(onSignedOut);
  useEffect(() => { signedOut.current = onSignedOut; });

  const load = useCallback(async () => {
    clearTimeout(timer.current);
    const mine = ++seq.current;
    setLoading(true);
    const { query: q, take, keep } = asked.current;
    const result = await fetchCustomers(q, { take, keep });
    if (mine !== seq.current) return;
    setLoading(false);
    if ("page" in result) { setError(null); setPage(result.page); }
    else if (result.status === 401) signedOut.current();
    else setError(result.error);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the list is loading from the start; the rest is set once the answer arrives
    void load();
    const latest = seq;
    return () => { latest.current++; clearTimeout(timer.current); };
  }, [load]);

  /** Searches, filters or orders differently: back to the first ones. */
  const change = (patch: Partial<CustomerQuery>) => {
    const next = { ...asked.current.query, ...patch };
    asked.current = { query: next, take: CUSTOMERS_STEP, keep: null };
    setQuery(next);
    clearTimeout(timer.current);
    if ("search" in patch && patch.search) timer.current = setTimeout(() => void load(), SEARCH_DELAY);
    else void load();
  };

  /** Loads the list again, done once the page shows it. `keep`: a customer just changed, who stays in sight. */
  const reload = (keep?: string) => {
    if (keep) asked.current = { ...asked.current, keep };
    return load();
  };

  const more = () => {
    asked.current = { ...asked.current, take: asked.current.take + CUSTOMERS_STEP };
    return load();
  };

  return { page, query, loading, error, change, reload, more };
}
