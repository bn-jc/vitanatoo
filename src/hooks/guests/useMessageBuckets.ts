import { useMemo, useState } from "react";
import type { Guest } from "@/lib/invitations";
import { getGuestMessageBucket, isOpenedWithoutReply, type MessageFilter } from "@/lib/guests/messageTemplates";
import { guestPhones } from "@/lib/guest-phones";
import { matchesGroupFilter } from "@/lib/guests/groups";

function inBucket(guests: Guest[], filter: MessageFilter): Guest[] {
  return filter === "ALL" ? guests
    : filter === "OPENED" ? guests.filter(isOpenedWithoutReply)
    : guests.filter((g) => getGuestMessageBucket(g) === filter);
}

export interface MessageBucketCounts {
  NOT_SENT: number;
  NUDGE: number;
  OPENED: number;
  CONFIRMED: number;
  FAILED: number;
  ALL: number;
}

/**
 * Categorizes guests into the Messages tab's buckets purely from
 * server-derived state (guest.status + guest.lastMessageStatus) — no
 * client-only "shared" flag, so the list is identical no matter which
 * device/browser the owner is on. `groupFilter` ("ALL", UNGROUPED_FILTER or
 * a group id) narrows every bucket and its count to one guest group, and
 * stays as the owner moves between buckets.
 */
export function useMessageBuckets(guests: Guest[]) {
  const [filter, setFilter] = useState<MessageFilter>("NOT_SENT");
  const [searchTerm, setSearchTerm] = useState("");
  const [groupFilter, setGroupFilter] = useState("ALL");

  const grouped = useMemo(() => guests.filter((g) => matchesGroupFilter(g, groupFilter)), [guests, groupFilter]);

  const counts = useMemo<MessageBucketCounts>(() => {
    const c: MessageBucketCounts = { NOT_SENT: 0, NUDGE: 0, OPENED: 0, CONFIRMED: 0, FAILED: 0, ALL: grouped.length };
    for (const g of grouped) {
      const bucket = getGuestMessageBucket(g);
      if (bucket !== "ALL") c[bucket]++;
      if (isOpenedWithoutReply(g)) c.OPENED++;
    }
    return c;
  }, [grouped]);

  // The current bucket across every group, for the group pills' counts.
  const bucketAllGroups = useMemo(() => inBucket(guests, filter), [guests, filter]);

  const bucketGuests = useMemo(() => {
    const base = inBucket(grouped, filter);
    if (!searchTerm.trim()) return base;
    const term = searchTerm.toLowerCase();
    return base.filter(
      (g) => g.name.toLowerCase().includes(term) || guestPhones(g).some((p) => p.includes(term.replace(/\s/g, "")))
    );
  }, [grouped, filter, searchTerm]);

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
    bucketAllGroups,
    /** Every guest in the chosen group, whatever their bucket. */
    groupGuests: grouped,
    groupFilter,
    setGroupFilter,
  };
}
