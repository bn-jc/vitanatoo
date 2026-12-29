import { useEffect } from "react";
import { Send } from "lucide-react";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";
import type { Guest, Invitation, Table } from "@/lib/invitations";
import { guestMessageText } from "@/lib/guests/messageTemplates";
import { whatsAppShareUrl } from "@/lib/whatsapp-share";
import { useSendMessage } from "./useSendMessage";

/** Whose message was opened and not yet answered for. The tab's storage: phones reload a page left for WhatsApp. */
const WAITING = "vitana.sentByHand";
const waitFor = (guestId: string | null) => {
  try {
    if (guestId) sessionStorage.setItem(WAITING, guestId);
    else sessionStorage.removeItem(WAITING);
  } catch {
    // Storage blocked: it's asked all the same, unless the page reloads.
  }
};
const waitingFor = () => {
  try {
    return sessionStorage.getItem(WAITING);
  } catch {
    return null;
  }
};

/**
 * "Enviar" where Vitana doesn't send (the free plan, or an instance with no
 * WhatsApp set up): opens the owner's own WhatsApp with the guest's message and
 * link ready, then asks whether it went: opening WhatsApp isn't sending, and a
 * guest wrongly marked as contacted would next get the reminder, never the
 * invitation. Call it straight from the tap, so the browser doesn't block the new tab.
 */
export function useOwnWhatsAppSend({ inv, guests, tables, ask, afterSend }: { inv: Invitation | null; guests: Guest[]; tables: Table[]; ask: (question: ConfirmModalState) => void; afterSend: () => Promise<void> }) {
  const { success, error } = useToast();
  const { sendOne } = useSendMessage();

  /** The text of the guest's WhatsApp template, for sending by hand; "" for one who declined. */
  const messageFor = (guest: Guest) =>
    inv ? guestMessageText(inv, guest, { tables, origin: typeof window !== "undefined" ? window.location.origin : "" }) : "";

  const askWhetherSent = (guest: Guest, text: string) =>
    ask({
      show: true,
      tone: "primary",
      icon: Send,
      title: `Enviou a mensagem a ${guest.name}?`,
      description: "Se não chegou a carregar em enviar no WhatsApp, escolha «Ainda não» e envie depois.",
      confirmText: "Sim, enviei",
      cancelText: "Ainda não",
      onCancel: () => waitFor(null),
      onConfirm: () => {
        waitFor(null);
        void sendOne(guest, "MANUAL", text).then(async (ok) => {
          if (!ok) return error("Não foi possível guardar. Tente novamente.");
          success(`${guest.name} marcado como contactado.`);
          await afterSend();
        });
      },
    });

  // Back from WhatsApp to a page the phone had closed meanwhile.
  useEffect(() => {
    const id = waitingFor();
    const guest = id && guests.find((g) => g.id === id);
    const text = guest && messageFor(guest);
    if (guest && text) askWhetherSent(guest, text);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the page opens
  }, []);

  const sendFromOwnWhatsApp = (guest: Guest) => {
    const text = messageFor(guest);
    if (!text) { error(`${guest.name} recusou o convite: não há mensagem para lhe enviar.`); return; }
    waitFor(guest.id);
    window.open(whatsAppShareUrl(guest.phone, text), "_blank", "noopener");
    askWhetherSent(guest, text);
  };

  return { messageFor, sendFromOwnWhatsApp };
}
