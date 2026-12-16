import { formatPhoneNumber } from "@/lib/phone";

/**
 * A link that opens the owner's own WhatsApp with a message ready to send:
 * to the guest's number when there is one, else to a contact they pick.
 * Only for an instance whose WhatsApp Cloud API isn't set up (the Messages
 * tab's "Enviar" then sends by hand, from the owner's phone); with it set up,
 * messages go server-side as approved templates (src/lib/whatsapp.ts).
 */
export function whatsAppShareUrl(phone: string | null | undefined, text: string): string {
  const number = phone?.trim() ? formatPhoneNumber(phone) : "";
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
