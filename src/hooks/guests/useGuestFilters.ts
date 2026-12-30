import { useEffect, useState } from "react";
import type { Guest } from "@/lib/invitations";
import { matchesGroupFilter } from "@/lib/guests/groups";
import { guestPhones } from "@/lib/guest-phones";
import { parseCompanionNames, isMissingCompanionNames } from "@/lib/companion-names";
import { isComingWithFewer } from "@/lib/guests/attending";

/** How many guests the list shows before "Mostrar mais". */
export const GUEST_PAGE_SIZE = 50;

/**
 * Narrower views for working through a long list: who still needs a table,
 * a phone number, their invite, the names of who comes with them, or hasn't
 * opened it yet; or one table's guests (`table:<id>`).
 */
export type GuestQuickFilter = "ALL" | "NO_TABLE" | "NO_PHONE" | "NOT_SENT" | "NOT_OPENED" | "MISSING_COMPANIONS" | "FEWER_COMING" | `table:${string}`;
export type GuestSort = "name" | "recent" | "responded" | "opened";

interface UseGuestFiltersParams {
  guests: Guest[];
  statusFilter: string;
  /** "ALL" (default), UNGROUPED_FILTER, or a group id. */
  groupFilter?: string;
}

/** Lowercase, without accents, so "joao" finds "João". */
export function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

export function matchesQuickFilter(g: Guest, filter: GuestQuickFilter): boolean {
  switch (filter) {
    case "NO_TABLE": return !g.tableId && g.status !== "DECLINED"; // who isn't coming needs none
    case "NO_PHONE": return !g.phone?.trim();
    case "NOT_SENT": return g.lastMessageStatus !== "SENT";
    case "NOT_OPENED": return !g.openedCount;
    case "MISSING_COMPANIONS": return isMissingCompanionNames(g);
    // Confirmed for fewer than invited: the seats to rework.
    case "FEWER_COMING": return g.status === "CONFIRMED" && isComingWithFewer(g);
    case "ALL": return true;
    default: return g.tableId === filter.slice("table:".length);
  }
}

export function matchesSearch(g: Guest, term: string): boolean {
  const q = normalizeSearch(term);
  if (!q) return true;
  if (normalizeSearch(g.name).includes(q)) return true;
  // "Rui" finds the Família Silva he comes with.
  if (parseCompanionNames(g.companionNames).some((n) => normalizeSearch(n).includes(q))) return true;
  // Phone numbers match however they're spaced ("84 123" finds "84123…").
  const digits = q.replace(/\D/g, "");
  return digits.length > 0 && digits.length === q.replace(/[\s+-]/g, "").length && guestPhones(g).some((p) => p.replace(/\D/g, "").includes(digits));
}

const byName = (a: Guest, b: Guest) => a.name.localeCompare(b.name, "pt", { sensitivity: "base", numeric: true });
const time = (d?: string | null) => (d ? new Date(d).getTime() : 0);

export function sortGuests(guests: Guest[], sort: GuestSort): Guest[] {
  const list = [...guests];
  if (sort === "recent") return list.sort((a, b) => time(b.createdAt) - time(a.createdAt) || byName(a, b));
  if (sort === "responded") return list.sort((a, b) => time(b.respondedAt) - time(a.respondedAt) || byName(a, b));
  // Most recently opened first; guests who never opened theirs last.
  if (sort === "opened") return list.sort((a, b) => time(b.lastOpenedAt) - time(a.lastOpenedAt) || byName(a, b));
  return list.sort(byName);
}

export function useGuestFilters({ guests, statusFilter, groupFilter = "ALL" }: UseGuestFiltersParams) {
  const [searchTerm, setSearchTerm] = useState("");
  const [quickFilter, setQuickFilter] = useState<GuestQuickFilter>("ALL");
  const [sort, setSort] = useState<GuestSort>("name");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [visibleCount, setVisibleCount] = useState(GUEST_PAGE_SIZE);

  // A new search or filter starts from an empty selection and the first page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds([]);
    setVisibleCount(GUEST_PAGE_SIZE);
  }, [searchTerm, statusFilter, groupFilter, quickFilter]);

  const filteredGuests = sortGuests(
    guests
      .filter((g) => {
        if (statusFilter === "CONFIRMED") return g.status === "CONFIRMED";
        if (statusFilter === "PENDING") return g.status === "PENDING";
        if (statusFilter === "DECLINED") return g.status === "DECLINED";
        return true;
      })
      .filter((g) => matchesGroupFilter(g, groupFilter))
      .filter((g) => matchesQuickFilter(g, quickFilter))
      .filter((g) => matchesSearch(g, searchTerm)),
    sort
  );
  const visibleGuests = filteredGuests.slice(0, visibleCount);
  const hiddenCount = filteredGuests.length - visibleGuests.length;
  const showMore = () => setVisibleCount((n) => n + GUEST_PAGE_SIZE);

  // The header checkbox works on what's on screen; the bulk bar then offers
  // "Selecionar todos os N" for the rest of the filtered list.
  const isAllVisibleSelected =
    visibleGuests.length > 0 && visibleGuests.every((g) => selectedIds.includes(g.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    const visibleIds = visibleGuests.map((g) => g.id);
    if (isAllVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => [...prev, ...visibleIds.filter((id) => !prev.includes(id))]);
    }
  };

  const selectAllFiltered = () => {
    const ids = filteredGuests.map((g) => g.id);
    setSelectedIds((prev) => [...prev, ...ids.filter((id) => !prev.includes(id))]);
  };

  const hasActiveFilters = searchTerm.trim() !== "" || statusFilter !== "ALL" || groupFilter !== "ALL" || quickFilter !== "ALL";

  return {
    searchTerm,
    setSearchTerm,
    quickFilter,
    setQuickFilter,
    sort,
    setSort,
    selectedIds,
    setSelectedIds,
    filteredGuests,
    visibleGuests,
    hiddenCount,
    showMore,
    isAllVisibleSelected,
    toggleSelect,
    toggleSelectAll,
    selectAllFiltered,
    hasActiveFilters,
  };
}
