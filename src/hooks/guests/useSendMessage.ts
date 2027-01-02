import { useRef, useState } from "react";
import { logSentMessage, resendInvitation, sendRegistryMessage, sendThankYouMessage, type Guest } from "@/lib/invitations";

export type MessageChannel = "WHATSAPP" | "MANUAL";

/** Single-guest send — used by the row-level "Enviar" action (Messages tab
 * and the Convidados tab alike) so both paths go through the exact same
 * dispatch/logging logic instead of each hand-rolling it. */
export function useSendMessage() {
  const [sending, setSending] = useState(false);

  /** WhatsApp sends the approved template that fits the guest; `message` is
   * what's recorded for a MANUAL (sent-by-hand) one. */
  const sendOne = async (guest: Guest, channel: MessageChannel, message = ""): Promise<boolean> => {
    setSending(true);
    try {
      return await logSentMessage(guest.id, channel, message);
    } finally {
      setSending(false);
    }
  };

  return { sending, sendOne };
}

export interface BulkSendOptions {
  resendInvite?: boolean;
  registry?: boolean;
  thankYou?: boolean;
}

export type BulkSendStatus = "queued" | "sending" | "sent" | "failed";

/**
 * Sequential bulk WhatsApp send: one guest at a time, each as the approved
 * template that fits them, or, with `resendInvite`, the invitation again
 * ("Reenviar convite"), or, with `registry`, the gift-list message
 * ("Lista de presentes"), or, with `thankYou`, the post-wedding thank-you
 * ("Enviar agora"). Cancellable mid-run; already-sent guests keep
 * their result.
 */
export function useBulkWhatsAppSend() {
  const [statuses, setStatuses] = useState<Record<string, BulkSendStatus>>({});
  const [running, setRunning] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const cancelledRef = useRef(false);

  const start = async (guests: Guest[], { resendInvite = false, registry = false, thankYou = false }: BulkSendOptions = {}) => {
    cancelledRef.current = false;
    setCancelled(false);
    setRunning(true);
    // Keeps what already went out or failed, so repeating the failed ones
    // doesn't lose everyone else's result. reset() starts afresh.
    setStatuses((prev) => ({
      ...Object.fromEntries(Object.entries(prev).filter(([, s]) => s === "sent" || s === "failed")),
      ...Object.fromEntries(guests.map((g) => [g.id, "queued" as BulkSendStatus])),
    }));

    for (const guest of guests) {
      if (cancelledRef.current) break;
      setStatuses((prev) => ({ ...prev, [guest.id]: "sending" }));
      const ok = thankYou
        ? !("error" in (await sendThankYouMessage(guest.id)))
        : registry
          ? !("error" in (await sendRegistryMessage(guest.id)))
          : resendInvite
            ? !("error" in (await resendInvitation(guest.id)))
            : await logSentMessage(guest.id, "WHATSAPP");
      setStatuses((prev) => ({ ...prev, [guest.id]: ok ? "sent" : "failed" }));
    }

    setRunning(false);
  };

  const cancel = () => {
    cancelledRef.current = true;
    setCancelled(true);
  };

  const reset = () => {
    cancelledRef.current = false;
    setCancelled(false);
    setStatuses({});
  };

  const values = Object.values(statuses);
  const sentCount = values.filter((s) => s === "sent").length;
  const failedCount = values.filter((s) => s === "failed").length;
  const done = !running && values.length > 0 && values.every((s) => s === "sent" || s === "failed");

  /** The run is over, whether it went through everyone or was cancelled. */
  const finished = !running && values.length > 0;

  return { statuses, running, done, cancelled, finished, sentCount, failedCount, start, cancel, reset };
}
