import { sendWhatsApp, sendWhatsAppImage } from "@/lib/whatsapp";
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

/** The note sent ahead of the forwarded message, saying what failed. */
export function buildCoupleFallbackNote(kind: CoupleFallbackKind, guestName: string, guestPhone: string | null | undefined): string {
  const phone = guestPhone?.trim() ? guestPhone.trim() : "sem número";
  const name = `*${guestName}*`;
  const what =
    kind === "INVITE" ? `o convite a ${name}` :
    kind === "CONFIRMED" ? `a confirmação a ${name}, que confirmou presença` :
    `a resposta a ${name}, que disse que não pode ir`;
  return `⚠️ Não foi possível enviar ${what} pelo WhatsApp (${phone}). A mensagem vai a seguir, é só reencaminhar.`;
}

/**
 * When a WhatsApp to a guest fails (a number not on WhatsApp, say), sends it
 * to the couple's own numbers (Settings > Contagem diária) instead, after a
 * note saying who it was for, so they can forward it by hand. The image, if
 * any, goes with the message as its caption, as the guest would have got it.
 * Skips a couple number that is the guest's own. Returns how many numbers it
 * reached; never throws.
 */
export async function forwardFailedToCouple({ couplePhonesJson, guestName, guestPhone, kind, message, image }: CoupleFallbackParams): Promise<number> {
  const guestFormatted = guestPhone?.trim() ? formatPhoneNumber(guestPhone) : null;
  const recipients = parseCouplePhones(couplePhonesJson).filter((p) => formatPhoneNumber(p) !== guestFormatted);
  const note = buildCoupleFallbackNote(kind, guestName, guestPhone);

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
