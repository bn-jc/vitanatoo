import type { Invitation as PrismaInvitation, Guest as PrismaGuest } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendWhatsApp, sendWhatsAppImage, type WhatsAppResult } from "@/lib/whatsapp";
import { buildRsvpCardData, resolveRsvpCardStyle } from "@/lib/rsvp-card";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { buildRsvpStatusMessage } from "@/lib/rsvp-notifications";
import { buildProgramText } from "@/lib/date-utils";
import { toClientInvitation } from "@/lib/db-utils";
import { logError } from "@/lib/logger";
import { forwardFailedToCouple } from "@/lib/whatsapp-couple-fallback";
import { peopleComing } from "@/lib/guests/attending";
import { isMetaWhatsAppConfigured } from "@/lib/whatsapp-meta";
import { confirmedTemplate, declinedTemplate } from "@/lib/whatsapp-meta-templates";
import { renderConfirmationHeader } from "@/lib/whatsapp-header-image";
import { getSiteUrl } from "@/lib/site-url";

export type RsvpAnswer = "CONFIRMED" | "DECLINED";

/** What the reply needs of the guest (as they are now) and their invitation. */
export type RsvpReplyGuest = Pick<PrismaGuest, "id" | "name" | "slug" | "invitationId" | "count" | "attendingCount" | "companionNames"> & {
  phone: string;
  invitation: PrismaInvitation;
};

export interface RsvpReplyAttempt {
  result: WhatsAppResult;
  message: string;
  /** The confirmation card, when one was drawn. */
  image: Buffer | null;
  fileName: string;
}

/** The reply's text, from the couple's template for that answer. */
export function buildRsvpReplyMessage(guest: RsvpReplyGuest, status: RsvpAnswer): string {
  return buildRsvpStatusMessage(status, {
    guestName: guest.name,
    brideName: guest.invitation.brideName,
    groomName: guest.invitation.groomName,
    nameOrder: guest.invitation.nameOrder,
    eventDate: guest.invitation.eventDate,
    location: guest.invitation.location,
    programText: buildProgramText(toClientInvitation(guest.invitation)),
    template: status === "CONFIRMED" ? guest.invitation.rsvpConfirmedTemplate : guest.invitation.rsvpDeclinedTemplate,
    companionNames: guest.companionNames,
  });
}

/**
 * WhatsApps the guest the reply to their RSVP. A confirmation also gets the
 * guest's personalised card (the text becomes its caption). Any failure
 * drawing or sending it falls back to the plain text, so the guest always
 * hears back. Doesn't log anything: see recordRsvpReply().
 */
export async function sendRsvpReply(guest: RsvpReplyGuest, status: RsvpAnswer, message: string): Promise<RsvpReplyAttempt> {
  if (isMetaWhatsAppConfigured()) return sendRsvpReplyTemplate(guest, status);
  const invitation = toClientInvitation(guest.invitation);
  let result: WhatsAppResult | null = null;
  let image: Buffer | null = null;
  const fileName = `convite-${guest.slug || "confirmado"}.png`;
  const cardStyle = resolveRsvpCardStyle(guest.invitation.rsvpCardStyle);
  if (status === "CONFIRMED" && cardStyle !== "none") {
    try {
      image = await renderRsvpCard(buildRsvpCardData(invitation, { name: guest.name, count: peopleComing(guest) }, cardStyle));
      result = await sendWhatsAppImage({ recipient: guest.phone, image, caption: message, fileName });
    } catch (cardError) {
      logError("RSVP Card", cardError);
    }
  }
  if (!result?.success) {
    result = await sendWhatsApp({ recipient: guest.phone, message });
  }
  return { result, message, image, fileName };
}

/**
 * With Meta's Cloud API: the reply goes as the couple's approved template
 * for that answer, the confirmation with the card (laid out wide) as its
 * image. The text the couple wrote in Settings doesn't apply; the
 * template's own text is what's sent, and logged.
 */
async function sendRsvpReplyTemplate(guest: RsvpReplyGuest, status: RsvpAnswer): Promise<RsvpReplyAttempt> {
  const fileName = `confirmacao-${guest.slug || "convidado"}.png`;
  if (status === "DECLINED") {
    const template = declinedTemplate(guest.invitation, guest);
    const result = await sendWhatsApp({ recipient: guest.phone, message: template.preview, template });
    return { result, message: template.preview, image: null, fileName };
  }
  const coming = peopleComing(guest);
  const template = confirmedTemplate(guest.invitation, guest, coming);
  let image: Buffer | null = null;
  try {
    image = await renderConfirmationHeader(toClientInvitation(guest.invitation), guest, coming, getSiteUrl());
  } catch (cardError) {
    logError("RSVP Card", cardError);
  }
  const result = image
    ? await sendWhatsAppImage({ recipient: guest.phone, image, caption: template.preview, fileName, template })
    : { success: false };
  return { result, message: template.preview, image, fileName };
}

/**
 * Logs the reply as a SentMessage and, when it didn't go through, sends it
 * to the couple to forward by hand, so it still reaches the guest.
 */
export async function recordRsvpReply(guest: RsvpReplyGuest, status: RsvpAnswer, { result, message, image, fileName }: RsvpReplyAttempt): Promise<void> {
  await prisma.sentMessage.create({
    data: {
      guestId: guest.id,
      invitationId: guest.invitationId,
      channel: "WHATSAPP",
      recipient: guest.phone,
      message,
      status: result.success ? "SENT" : "FAILED", // provider-agnostic; see src/lib/sent-message-status.ts
      messageId: result.messageId,
    },
  });
  if (!result.success) {
    await forwardFailedToCouple({
      couplePhonesJson: guest.invitation.countdownRecipientPhones,
      guestName: guest.name,
      guestPhone: guest.phone,
      kind: status,
      message,
      image: image ? { data: image, fileName } : null,
      notOnWhatsApp: result.notOnWhatsApp,
    });
  }
}
