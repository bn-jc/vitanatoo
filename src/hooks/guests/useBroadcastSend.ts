import { useEffect, useState } from "react";
import {
  getMessagePreview,
  openWhatsAppShare,
  openSMSShare,
  logSentMessage,
  type Guest,
} from "@/lib/invitations";
import type { BroadcastFilter } from "@/lib/exportMassSendingCsv";

interface UseBroadcastSendParams {
  invitationId: string;
  broadcastFilter: BroadcastFilter;
  waTemplate: string;
  nudgeTemplate: string;
  infoTemplate: string;
  sharedGuestIds: string[];
  markAsShared: (guestId: string) => void;
  loadLogs: () => Promise<void> | void;
  startAutoAdvance: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

/**
 * handleBroadcastWhatsAppShare is sync/fire-and-forget for logging while
 * handleBroadcastSMSSend is async and awaits logSentMessage — keep this
 * asymmetry, it's not accidental duplication to DRY up.
 */
export function useBroadcastSend({
  invitationId,
  broadcastFilter,
  waTemplate,
  nudgeTemplate,
  infoTemplate,
  sharedGuestIds,
  markAsShared,
  loadLogs,
  startAutoAdvance,
  onSuccess,
  onError,
}: UseBroadcastSendParams) {
  const [sentOverlayGuestId, setSentOverlayGuestId] = useState<string | null>(null);
  const [swipeHintShown, setSwipeHintShown] = useState(false);
  const [confettiGuestId, setConfettiGuestId] = useState<string | null>(null);
  const [sendingSMS, setSendingSMS] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hintShown = localStorage.getItem("vitanatoo_swipe_hint_shown");
      if (hintShown) setSwipeHintShown(true);
    }
  }, []);

  const getBroadcastMessage = (g: Guest) => {
    let message = waTemplate;
    if (broadcastFilter === "NUDGE") {
      message = nudgeTemplate;
    } else if (broadcastFilter === "CONFIRMED") {
      message = infoTemplate;
    } else if (broadcastFilter === "ALL") {
      const isSent = sharedGuestIds.includes(g.id);
      if (g.status === "CONFIRMED") {
        message = infoTemplate;
      } else if (isSent) {
        message = nudgeTemplate;
      } else {
        message = waTemplate;
      }
    }
    return getMessagePreview(message, g.name, invitationId, g.id, window.location.origin);
  };

  const dismissSwipeHint = () => {
    setSwipeHintShown(true);
    localStorage.setItem("vitanatoo_swipe_hint_shown", "1");
  };

  const handleBroadcastWhatsAppShare = (g: Guest) => {
    const message = getBroadcastMessage(g);
    openWhatsAppShare({ phone: g.phone || "", message });

    markAsShared(g.id);
    setConfettiGuestId(g.id);
    setSentOverlayGuestId(g.id);
    setTimeout(() => {
      setConfettiGuestId(null);
      setSentOverlayGuestId(null);
    }, 1800);
    startAutoAdvance();

    if (!swipeHintShown) {
      dismissSwipeHint();
    }

    logSentMessage(g.id, "WHATSAPP", message)
      .then(() => {
        loadLogs();
      })
      .catch((err) => console.error("Error logging whatsapp share", err));

    setTimeout(() => {
      onSuccess(`✅ Mensagem aberta para ${g.name}!`);
    }, 100);
  };

  const handleBroadcastSMSSend = async (g: Guest) => {
    const message = getBroadcastMessage(g);

    setSendingSMS(true);
    openSMSShare({ phone: g.phone || "", message });

    markAsShared(g.id);
    setConfettiGuestId(g.id);
    setSentOverlayGuestId(g.id);
    setTimeout(() => {
      setConfettiGuestId(null);
      setSentOverlayGuestId(null);
    }, 1800);
    startAutoAdvance();

    if (!swipeHintShown) {
      dismissSwipeHint();
    }

    const ok = await logSentMessage(g.id, "SMS", message);
    setSendingSMS(false);

    if (ok) {
      await loadLogs();
      onSuccess(`✅ Mensagem de SMS aberta para ${g.name}!`);
    } else {
      onError("Erro ao registar o envio de SMS.");
    }
  };

  return {
    sentOverlayGuestId,
    swipeHintShown,
    dismissSwipeHint,
    confettiGuestId,
    sendingSMS,
    getBroadcastMessage,
    handleBroadcastWhatsAppShare,
    handleBroadcastSMSSend,
  };
}
