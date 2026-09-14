import { useEffect, useState } from "react";

/**
 * Tracks which guests have already been sent a message, persisted per-invitation
 * in localStorage. Shared by the broadcast queue (via GuestProvider) and the
 * single-guest composer, which previously each read/wrote this list independently.
 */
export function useSharedGuestIds(invitationId: string | undefined) {
  const [sharedGuestIds, setSharedGuestIds] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem(`vitanatoo_shared_guests_${invitationId}`);
    if (saved) {
      try {
        setSharedGuestIds(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing shared guest list", e);
      }
    }
  }, [invitationId]);

  const persist = (next: string[]) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(`vitanatoo_shared_guests_${invitationId}`, JSON.stringify(next));
    }
  };

  const markAsShared = (guestId: string) => {
    setSharedGuestIds((prev) => {
      const next = prev.includes(guestId) ? prev : [...prev, guestId];
      persist(next);
      return next;
    });
  };

  const unmarkAsShared = (guestId: string) => {
    setSharedGuestIds((prev) => {
      const next = prev.filter((id) => id !== guestId);
      persist(next);
      return next;
    });
  };

  return { sharedGuestIds, setSharedGuestIds, markAsShared, unmarkAsShared };
}
