import { useEffect, useState } from "react";
import {
  getMessagePreview,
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
 * Both handleBroadcastWhatsAppShare and handleBroadcastSMSSend are async and
 * await logSentMessage, since WhatsApp now dispatches server-side via
 * Evolution API (POST /api/guests/[id]/notify) and can genuinely fail —
 * unlike the old wa.me deep link, which always "succeeded" instantly.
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
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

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

  const handleBroadcastWhatsAppShare = async (g: Guest) => {
    const message = getBroadcastMessage(g);

    setSendingWhatsApp(true);
    const ok = await logSentMessage(g.id, "WHATSAPP", message);
    setSendingWhatsApp(false);

    if (!ok) {
      onError(`Erro ao enviar mensagem por WhatsApp para ${g.name}.`);
      return;
    }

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

    await loadLogs();
    onSuccess(`✅ Mensagem enviada para ${g.name}!`);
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
    sendingWhatsApp,
    getBroadcastMessage,
    handleBroadcastWhatsAppShare,
    handleBroadcastSMSSend,
  };
}
