"use client";
import { useState } from "react";
import type { Guest } from "@/lib/invitations";
import { useBulkWhatsAppSend, type BulkSendOptions } from "./useSendMessage";

/**
 * A bulk WhatsApp run in the Messages tab and its progress modal: who it
 * goes to and what it sends, so "repetir os que falharam" sends the same
 * thing again to the ones that failed.
 */
export function useBulkRun() {
  const bulkSend = useBulkWhatsAppSend();
  const [showProgress, setShowProgress] = useState(false);
  const [guests, setGuests] = useState<Guest[]>([]);
  // What the run sends ("Reenviar convite", "Lista de presentes", ...).
  const [options, setOptions] = useState<BulkSendOptions>({});

  const start = (toSend: Guest[], runOptions: BulkSendOptions = {}) => {
    setGuests(toSend);
    setOptions(runOptions);
    setShowProgress(true);
    bulkSend.reset();
    bulkSend.start(toSend, runOptions);
  };

  const retryFailed = () => {
    const failedGuests = guests.filter((g) => bulkSend.statuses[g.id] === "failed");
    if (failedGuests.length === 0) return;
    bulkSend.start(failedGuests, options);
  };

  /** Closes the modal and forgets the run. */
  const close = () => {
    setShowProgress(false);
    bulkSend.reset();
  };

  return { bulkSend, showProgress, guests, start, retryFailed, close };
}
