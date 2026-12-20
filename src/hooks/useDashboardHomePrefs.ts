import { useCallback, useState } from "react";
import { isHomeSort, isHomeView, type HomeSort, type HomeView } from "@/lib/dashboard-home";

const KEY = "vitana-dashboard-home";

function read(): { view: HomeView; sort: HomeSort } {
  const fallback = { view: "cards" as HomeView, sort: "date" as HomeSort };
  if (typeof window === "undefined") return fallback;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { view: isHomeView(saved.view) ? saved.view : fallback.view, sort: isHomeSort(saved.sort) ? saved.sort : fallback.sort };
  } catch {
    return fallback;
  }
}

/** The dashboard home's layout and order, remembered on this device. */
export function useDashboardHomePrefs() {
  const [prefs, setPrefs] = useState(read);
  const update = useCallback((next: Partial<{ view: HomeView; sort: HomeSort }>) => {
    setPrefs((current) => {
      const merged = { ...current, ...next };
      try { localStorage.setItem(KEY, JSON.stringify(merged)); } catch { /* private mode: just this visit */ }
      return merged;
    });
  }, []);
  return { ...prefs, setView: (view: HomeView) => update({ view }), setSort: (sort: HomeSort) => update({ sort }) };
}
