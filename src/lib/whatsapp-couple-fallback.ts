import { sendWhatsApp, sendWhatsAppImage } from "@/lib/whatsapp";
import { isMetaWhatsAppConfigured } from "@/lib/whatsapp-meta";
import { formatPhoneNumber } from "@/lib/phone";
import { logError } from "@/lib/logger";

/** Which guest message failed: the invitation, or the reply to their RSVP. */
export type CoupleFallbackKind = "INVITE" | "CONFIRMED" | "DECLINED";

export interface CoupleFallbackParams {
  /** Invitation.countdownRecipientPhones as stored: a JSON string array. */
  couplePhonesJson: string | null | undefined;
  guestName: string;
  guestPhone: string | null | undefined;
  kind: CoupleFallbackKind;
  /** The message the guest should have got, forwarded as it is. */
  message: string;
  /** The image that went with it (invite image or confirmation card), if any. */
  image?: { data: Buffer; fileName: string } | null;
  /** WhatsApp said the guest's number has no WhatsApp account. */
  notOnWhatsApp?: boolean;
}

/** The couple's own numbers, from the "Contagem diária" settings. */
export function parseCouplePhones(raw: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === "string" && p.trim() !== "") : [];
  } catch {
    return [];
  }
}

/**
 * The note sent ahead of the forwarded message: why the couple are getting
 * a message meant for a guest, and what to do with it.
 */
export function buildCoupleFallbackNote(kind: CoupleFallbackKind, guestName: string, guestPhone: string | null | undefined, notOnWhatsApp = false): string {
  const name = `*${guestName}*`;
  const what =
    kind === "INVITE" ? `o convite de ${name} não lhe chegou` :
    kind === "CONFIRMED" ? `${name} confirmou presença, mas a confirmação não lhe chegou` :
    `${name} disse que não pode ir, mas a nossa resposta não lhe chegou`;
  const phone = guestPhone?.trim();
  const why =
    !phone ? "não tem número de telefone guardado" :
    notOnWhatsApp ? `o número ${phone} não tem WhatsApp` :
    `o WhatsApp não aceitou o envio para o número ${phone}`;
  return [
    `⚠️ Estão a receber esta mensagem porque ${what}: ${why}.`,
    "A mensagem que era para o convidado vem a seguir. Reencaminhem-lha por outro número ou outro meio.",
    "Nas Mensagens continua marcado como \"Falhou\".",
  ].join("\n\n");
}

/**
 * When a WhatsApp to a guest fails (a number not on WhatsApp, say), sends it
 * to the couple's own numbers (Settings > Contagem diária) instead, after a
 * note saying who it was for and why it didn't reach them, so they can
 * forward it by hand. The image, if any, goes with the message as its
 * caption, as the guest would have got it.
 * Skips a couple number that is the guest's own. Returns how many numbers it
 * reached; never throws.
 *
 * Not with Meta's Cloud API: there the note and the forwarded message would
 * be free text, which Meta only delivers within 24 hours of the couple
 * writing to the number. The failure stays in the Messages tab instead.
 */
export async function forwardFailedToCouple({ couplePhonesJson, guestName, guestPhone, kind, message, image, notOnWhatsApp }: CoupleFallbackParams): Promise<number> {
  if (isMetaWhatsAppConfigured()) return 0;
  const guestFormatted = guestPhone?.trim() ? formatPhoneNumber(guestPhone) : null;
  const recipients = parseCouplePhones(couplePhonesJson).filter((p) => formatPhoneNumber(p) !== guestFormatted);
  const note = buildCoupleFallbackNote(kind, guestName, guestPhone, notOnWhatsApp);

  let reached = 0;
  for (const recipient of recipients) {
    try {
      const noteResult = await sendWhatsApp({ recipient, message: note });
      if (!noteResult.success) continue;
      let result = image
        ? await sendWhatsAppImage({ recipient, image: image.data, caption: message, fileName: image.fileName })
        : null;
      if (!result?.success) result = await sendWhatsApp({ recipient, message });
      if (result.success) reached++;
    } catch (error) {
      logError("WhatsApp Couple Fallback", error);
    }
  }
  return reached;
}
