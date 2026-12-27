"use client";
import { useEffect, useState } from "react";
import { EVERY_CUSTOMER } from "@/lib/admin-customers";
import { SEARCH_DELAY, fetchCustomers, type CustomerPage } from "./useAdminCustomers";

/** Finding one customer out of all of them, except `not`: the first `take` the search finds, while `active`. */
export function useCustomerPicker({ search, not, take, active }: { search: string; not: string; take: number; active: boolean }) {
  const [page, setPage] = useState<CustomerPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    let current = true;
    const timer = setTimeout(async () => {
      const result = await fetchCustomers({ ...EVERY_CUSTOMER, search }, { take, not });
      if (!current) return;
      if ("page" in result) { setPage(result.page); setError(null); }
      else setError(result.error);
    }, search ? SEARCH_DELAY : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [active, search, not, take]);

  return { page, error };
}
