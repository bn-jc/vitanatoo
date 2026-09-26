import { useEffect, useState } from "react";
import type { Guest } from "@/lib/invitations";

/** Multi-select checkboxes over whatever guest list is currently visible
 * (a message bucket, possibly search-filtered). Selection resets whenever
 * the visible list changes identity, so stale picks from a previous
 * bucket/search never carry over into a bulk send. */
export function useMessageSelection(visibleGuests: Guest[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    // Keep the existing array when it's already empty: a fresh `[]` is a new
    // state value, which re-renders, and if the caller passes a new (but
    // equal) array each render, the effect fires again, forever.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds((prev) => (prev.length === 0 ? prev : []));
  }, [visibleGuests]);

  const isAllSelected = visibleGuests.length > 0 && visibleGuests.every((g) => selectedIds.includes(g.id));

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    setSelectedIds(isAllSelected ? [] : visibleGuests.map((g) => g.id));
  };

  const clear = () => setSelectedIds([]);

  const selectedGuests = visibleGuests.filter((g) => selectedIds.includes(g.id));

  return { selectedIds, setSelectedIds, selectedGuests, isAllSelected, toggle, toggleAll, clear };
}
