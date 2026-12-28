import { useToast } from "@/components/ui/Toast";
import type { Guest, Invitation, Table } from "@/lib/invitations";
import { guestMessageText } from "@/lib/guests/messageTemplates";
import { whatsAppShareUrl } from "@/lib/whatsapp-share";
import { useSendMessage } from "./useSendMessage";

/**
 * "Enviar" where Vitana doesn't send (the free plan, or an instance with no
 * WhatsApp set up): opens the owner's own WhatsApp with the guest's message and
 * link ready, and marks the guest as contacted. Call it straight from the tap,
 * so the browser doesn't block the new tab.
 */
export function useOwnWhatsAppSend({ inv, tables, afterSend }: { inv: Invitation | null; tables: Table[]; afterSend: () => Promise<void> }) {
  const { success, error } = useToast();
  const { sendOne } = useSendMessage();

  /** The same text as the guest's WhatsApp template, "" for one who declined. */
  const messageFor = (guest: Guest) =>
    inv ? guestMessageText(inv, guest, { tables, origin: typeof window !== "undefined" ? window.location.origin : "" }) : "";

  const sendFromOwnWhatsApp = (guest: Guest) => {
    const text = messageFor(guest);
    if (!text) { error(`${guest.name} recusou o convite: não há mensagem para lhe enviar.`); return; }
    window.open(whatsAppShareUrl(guest.phone, text), "_blank", "noopener");
    void sendOne(guest, "MANUAL", text).then(async (ok) => {
      if (!ok) return;
      success(`${guest.name} marcado como contactado.`);
      await afterSend();
    });
  };

  return { messageFor, sendFromOwnWhatsApp };
}
