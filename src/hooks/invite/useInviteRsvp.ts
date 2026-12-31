"use client";
import { useEffect, useState } from "react";
import type { Guest, Invitation } from "@/lib/invitations";
import type { RsvpDetails } from "@/components/invite/RsvpSection";
import { isDemoInvitationId } from "@/lib/demo-invitations";
import { posthog } from "@/lib/posthog-client";
import { getRsvpDeadline, formatRsvpDeadline, isRsvpDeadlinePassed as isInvitationRsvpDeadlinePassed } from "@/lib/rsvp-deadline";

export type RsvpAnswer = 'CONFIRMED' | 'DECLINED';

const answerOf = (g: Guest | null): RsvpAnswer | null =>
  g?.status === "CONFIRMED" || g?.status === "DECLINED" ? g.status : null;

const SAVE_ERROR = "Não conseguimos guardar a sua resposta. Veja a internet e toque outra vez.";

/**
 * The guest on their invitation and their answer: loaded from the server's
 * copy (or fetched by `guestId` after the page loads), and sent with
 * `handleRSVP`, which saves it on the guest and keeps what the server kept.
 */
export function useInviteRsvp(inv: Invitation, guestId: string | undefined, initialGuest: Guest | null) {
  const initialResponse = answerOf(initialGuest);
  const [guest, setGuest] = useState<Guest | null>(initialGuest);
  const [rsvpDone, setRsvpDone] = useState(initialResponse !== null);
  const [rsvpStatus, setRsvpStatus] = useState<RsvpAnswer | null>(initialResponse);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  // Whether the server is sending the guest a WhatsApp reply to this RSVP.
  const [whatsappReplyComing, setWhatsappReplyComing] = useState(false);

  useEffect(() => {
    const applyGuest = (g: Guest) => {
      setGuest(g);
      const answer = answerOf(g);
      if (answer) {
        setRsvpDone(true);
        setRsvpStatus(answer);
      }
    };

    // Already in the page when the server resolved the guest's link.
    if (initialGuest) {
      applyGuest(initialGuest);
      return;
    }
    if (guestId && inv.id) {
      // Fetch only this specific guest — avoids loading the full list client-side
      (async () => {
        try {
          const res = await fetch(`/api/guests/${guestId}`);
          if (res.ok) applyGuest(await res.json());
        } catch {
          // Guest fetch failed silently — RSVP will still work via the API
        }
      })();
    }
  }, [inv.id, guestId, initialGuest]);

  const isRsvpDeadlinePassed = () => !isDemoInvitationId(inv.id) && isInvitationRsvpDeadlinePassed(inv);

  const getRsvpDeadlineText = () => {
    const deadline = getRsvpDeadline(inv);
    return deadline ? formatRsvpDeadline(deadline.date) : "";
  };

  const track = (status: RsvpAnswer, success: boolean) => {
    if (posthog.__loaded) posthog.capture("rsvp_submitted", { status, success, eventSlug: inv.slug });
  };

  const handleRSVP = async (status: RsvpAnswer, details?: RsvpDetails) => {
    setRsvpError(null);
    setWhatsappReplyComing(false);
    if (isRsvpDeadlinePassed()) {
      setRsvpError("O período de confirmação de presença (RSVP) já terminou.");
      return;
    }
    if (guestId && guest) {
      try {
        const res = await fetch(`/api/guests/${guestId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, ...details }),
        });
        if (!res.ok) {
          setRsvpError(SAVE_ERROR);
          track(status, false);
          return;
        }
        const saved = await res.json().catch(() => null);
        setWhatsappReplyComing(saved?.whatsappReply === "SENDING");
        // What the server kept, for the confirmed screen and "Alterar".
        if (saved && ("companionNames" in saved || "attendingCount" in saved)) {
          setGuest({ ...guest, companionNames: saved.companionNames ?? null, attendingCount: saved.attendingCount ?? null });
        }
      } catch {
        setRsvpError(SAVE_ERROR);
        track(status, false);
        return;
      }
      track(status, true);
    }
    setRsvpStatus(status);
    setRsvpDone(true);
  };

  return {
    guest,
    rsvpDone,
    setRsvpDone,
    rsvpStatus,
    rsvpError,
    whatsappReplyComing,
    handleRSVP,
    isRsvpDeadlinePassed,
    getRsvpDeadlineText,
  };
}
