import { useEffect, useMemo, useState } from "react";
import type { Guest } from "@/lib/invitations";
import type { BroadcastFilter } from "@/lib/guests/messageTemplates";

export function useBroadcastQueue(guests: Guest[], sharedGuestIds: string[]) {
  const [broadcastFilter, setBroadcastFilter] = useState<BroadcastFilter>("NOT_SENT");
  const [broadcastSearchTerm, setBroadcastSearchTerm] = useState("");
  const [queueIndex, setQueueIndex] = useState(0);

  const activeQueue = useMemo(() => {
    let queue: Guest[] = [];
    if (broadcastFilter === "NOT_SENT") {
      queue = guests.filter(
        (g) => g.status?.toUpperCase() === "PENDING" && !sharedGuestIds.includes(g.id)
      );
    } else if (broadcastFilter === "NUDGE") {
      queue = guests.filter(
        (g) => g.status?.toUpperCase() === "PENDING" && sharedGuestIds.includes(g.id)
      );
    } else if (broadcastFilter === "CONFIRMED") {
      queue = guests.filter((g) => g.status?.toUpperCase() === "CONFIRMED");
    } else if (broadcastFilter === "ALL") {
      queue = guests;
    }

    if (broadcastSearchTerm.trim()) {
      const term = broadcastSearchTerm.toLowerCase();
      queue = queue.filter(
        (g) => g.name.toLowerCase().includes(term) || (g.phone && g.phone.includes(term))
      );
    }
    return queue;
  }, [guests, sharedGuestIds, broadcastFilter, broadcastSearchTerm]);

  useEffect(() => {
    if (activeQueue.length > 0 && queueIndex >= activeQueue.length) {
      setQueueIndex(activeQueue.length - 1);
    }
  }, [activeQueue.length, queueIndex]);

  return {
    broadcastFilter,
    setBroadcastFilter,
    broadcastSearchTerm,
    setBroadcastSearchTerm,
    queueIndex,
    setQueueIndex,
    activeQueue,
  };
}
