import { useMemo, useState } from "react";
import type { Guest } from "@/lib/invitations";
import { getGuestMessageBucket, type MessageFilter } from "@/lib/guests/messageTemplates";

export interface MessageBucketCounts {
  NOT_SENT: number;
  NUDGE: number;
  CONFIRMED: number;
  FAILED: number;
  ALL: number;
}

/**
 * Categorizes guests into the Messages tab's buckets purely from
 * server-derived state (guest.status + guest.lastMessageStatus) — no
 * client-only "shared" flag, so the list is identical no matter which
 * device/browser the owner is on.
 */
export function useMessageBuckets(guests: Guest[]) {
  const [filter, setFilter] = useState<MessageFilter>("NOT_SENT");
  const [searchTerm, setSearchTerm] = useState("");

  const counts = useMemo<MessageBucketCounts>(() => {
    const c: MessageBucketCounts = { NOT_SENT: 0, NUDGE: 0, CONFIRMED: 0, FAILED: 0, ALL: guests.length };
    for (const g of guests) {
      const bucket = getGuestMessageBucket(g);
      if (bucket !== "ALL") c[bucket]++;
    }
    return c;
  }, [guests]);

  const bucketGuests = useMemo(() => {
    const base =
      filter === "ALL" ? guests : guests.filter((g) => getGuestMessageBucket(g) === filter);
    if (!searchTerm.trim()) return base;
    const term = searchTerm.toLowerCase();
    return base.filter(
      (g) => g.name.toLowerCase().includes(term) || (g.phone && g.phone.includes(term))
    );
  }, [guests, filter, searchTerm]);

  const changeFilter = (next: MessageFilter) => {
    setFilter(next);
    setSearchTerm("");
  };

  return {
    filter,
    setFilter: changeFilter,
    searchTerm,
    setSearchTerm,
    counts,
    bucketGuests,
  };
}
