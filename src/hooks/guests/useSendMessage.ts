import { useRef, useState } from "react";
import { logSentMessage, type Guest } from "@/lib/invitations";
import { humanSendGaps } from "@/lib/whatsapp-pacing";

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

/**
 * Sequential bulk WhatsApp send — the only channel that can genuinely be
 * automated to many recipients. Waits a random, person-like gap between
 * messages (`humanSendGaps()`), since WhatsApp bans numbers that send many
 * messages back to back; `nextSendAt` says when the next one goes, for a
 * countdown. Cancellable mid-run, including during a wait; already-sent
 * guests keep their result. `gaps` is only swapped out by tests.
 */
export function useBulkWhatsAppSend(gaps: (count: number) => number[] = humanSendGaps) {
  const [statuses, setStatuses] = useState<Record<string, BulkSendStatus>>({});
  const [running, setRunning] = useState(false);
  const [nextSendAt, setNextSendAt] = useState<number | null>(null);
  const cancelledRef = useRef(false);
  const stopWaitRef = useRef<(() => void) | null>(null);

  /** Resolves after `ms`, or as soon as the run is cancelled. */
  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        stopWaitRef.current = null;
        resolve();
      }
      stopWaitRef.current = done;
    });

  const start = async (guests: Guest[], resolveMessage: (guest: Guest) => string, withImage = false) => {
    cancelledRef.current = false;
    setRunning(true);
    setStatuses(Object.fromEntries(guests.map((g) => [g.id, "queued" as BulkSendStatus])));
    const pauses = gaps(guests.length);

    for (const [i, guest] of guests.entries()) {
      if (i > 0 && pauses[i - 1] > 0) {
        setNextSendAt(Date.now() + pauses[i - 1]);
        await wait(pauses[i - 1]);
        setNextSendAt(null);
      }
      if (cancelledRef.current) break;
      setStatuses((prev) => ({ ...prev, [guest.id]: "sending" }));
      const ok = await logSentMessage(guest.id, "WHATSAPP", resolveMessage(guest), withImage);
      setStatuses((prev) => ({ ...prev, [guest.id]: ok ? "sent" : "failed" }));
    }

    setRunning(false);
  };

  const cancel = () => {
    cancelledRef.current = true;
    stopWaitRef.current?.();
  };

  const reset = () => {
    cancelledRef.current = false;
    setStatuses({});
  };

  const values = Object.values(statuses);
  const sentCount = values.filter((s) => s === "sent").length;
  const failedCount = values.filter((s) => s === "failed").length;
  const done = !running && values.length > 0 && values.every((s) => s === "sent" || s === "failed");

  return { statuses, running, done, sentCount, failedCount, nextSendAt, start, cancel, reset };
}
