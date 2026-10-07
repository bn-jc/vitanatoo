import { useRef, useState } from "react";
import { logSentMessage, type Guest } from "@/lib/invitations";

export type MessageChannel = "WHATSAPP" | "MANUAL";

/** Single-guest send — used by the row-level "Enviar" action (Messages tab
 * and the Convidados tab alike) so both paths go through the exact same
 * dispatch/logging logic instead of each hand-rolling it. */
export function useSendMessage() {
  const [sending, setSending] = useState(false);

  /** `withImage` attaches the guest's image invite to a WhatsApp message. */
  const sendOne = async (guest: Guest, channel: MessageChannel, message: string, withImage = false): Promise<boolean> => {
    setSending(true);
    try {
      return await logSentMessage(guest.id, channel, message, withImage);
    } finally {
      setSending(false);
    }
  };

  return { sending, sendOne };
}

export type BulkSendStatus = "queued" | "sending" | "sent" | "failed";

const SEND_DELAY_MS = 350;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sequential bulk WhatsApp send — the only channel that can genuinely be
 * automated to many recipients. Cancellable mid-run; already-sent guests
 * keep their result.
 */
export function useBulkWhatsAppSend() {
  const [statuses, setStatuses] = useState<Record<string, BulkSendStatus>>({});
  const [running, setRunning] = useState(false);
  const cancelledRef = useRef(false);

  const start = async (guests: Guest[], resolveMessage: (guest: Guest) => string, withImage = false) => {
    cancelledRef.current = false;
    setRunning(true);
    setStatuses(Object.fromEntries(guests.map((g) => [g.id, "queued" as BulkSendStatus])));

    for (const guest of guests) {
      if (cancelledRef.current) break;
      setStatuses((prev) => ({ ...prev, [guest.id]: "sending" }));
      const ok = await logSentMessage(guest.id, "WHATSAPP", resolveMessage(guest), withImage);
      setStatuses((prev) => ({ ...prev, [guest.id]: ok ? "sent" : "failed" }));
      if (!cancelledRef.current) await delay(SEND_DELAY_MS);
    }

    setRunning(false);
  };

  const cancel = () => {
    cancelledRef.current = true;
  };

  const reset = () => {
    cancelledRef.current = false;
    setStatuses({});
  };

  const values = Object.values(statuses);
  const sentCount = values.filter((s) => s === "sent").length;
  const failedCount = values.filter((s) => s === "failed").length;
  const done = !running && values.length > 0 && values.every((s) => s === "sent" || s === "failed");

  return { statuses, running, done, sentCount, failedCount, start, cancel, reset };
}
