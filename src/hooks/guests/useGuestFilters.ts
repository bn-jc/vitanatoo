import { useEffect, useState } from "react";
import type { Guest } from "@/lib/invitations";
import { matchesGroupFilter } from "@/lib/guests/groups";

interface UseGuestFiltersParams {
  guests: Guest[];
  statusFilter: string;
  /** "ALL" (default), UNGROUPED_FILTER, or a group id. */
  groupFilter?: string;
}

export function useGuestFilters({ guests, statusFilter, groupFilter = "ALL" }: UseGuestFiltersParams) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Clear selections when filters/search changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds([]);
  }, [searchTerm, statusFilter, groupFilter]);

  const filteredGuests = guests
    .filter((g) => {
      if (statusFilter === "CONFIRMED") return g.status === "CONFIRMED";
      if (statusFilter === "PENDING") return g.status === "PENDING";
      if (statusFilter === "DECLINED") return g.status === "DECLINED";
      return true;
    })
    .filter((g) => matchesGroupFilter(g, groupFilter))
    .filter(
      (g) =>
        g.name.toLowerCase().includes(searchTerm.toLowerCase()) || g.phone?.includes(searchTerm)
    );

  const isAllFilteredSelected =
    filteredGuests.length > 0 && filteredGuests.every((g) => selectedIds.includes(g.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const filteredIds = filteredGuests.map((g) => g.id);
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => {
        const next = [...prev];
        filteredGuests.forEach((g) => {
          if (!next.includes(g.id)) next.push(g.id);
        });
        return next;
      });
    }
  };

  return {
    searchTerm,
    setSearchTerm,
    selectedIds,
    setSelectedIds,
    filteredGuests,
    isAllFilteredSelected,
    toggleSelect,
    toggleSelectAll,
  };
}
