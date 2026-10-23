import type { Invitation as PrismaInvitation, Guest as PrismaGuest } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendWhatsAppTemplate, type WhatsAppResult, type WhatsAppTemplate } from "@/lib/whatsapp";
import { toClientInvitation } from "@/lib/db-utils";
import { logError } from "@/lib/logger";
import { peopleComing } from "@/lib/guests/attending";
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
  /** The text the guest got (the template's body, filled in). */
  message: string;
}

/** The approved template for the answer: confirmation or refusal. */
export function rsvpReplyTemplate(guest: RsvpReplyGuest, status: RsvpAnswer): WhatsAppTemplate {
  return status === "CONFIRMED"
    ? confirmedTemplate(guest.invitation, guest, peopleComing(guest))
    : declinedTemplate(guest.invitation, guest);
}

/**
 * WhatsApps the guest the reply to their RSVP, as the couple's approved
 * template for that answer; the confirmation carries the guest's
 * confirmation card, laid out wide, as its image. The confirmation can't go
 * without it, so a card that can't be drawn fails the send. Doesn't log
 * anything: see recordRsvpReply().
 */
export async function sendRsvpReply(guest: RsvpReplyGuest, status: RsvpAnswer): Promise<RsvpReplyAttempt> {
  const template = rsvpReplyTemplate(guest, status);
  let headerImage: { data: Buffer; fileName: string } | null = null;
  if (template.imageHeader) {
    try {
      const data = await renderConfirmationHeader(toClientInvitation(guest.invitation), guest, peopleComing(guest), getSiteUrl());
      headerImage = { data, fileName: `confirmacao-${guest.slug || "convidado"}.png` };
    } catch (cardError) {
      logError("RSVP Card", cardError);
      return { result: { success: false }, message: template.preview };
    }
  }
  const result = await sendWhatsAppTemplate({ recipient: guest.phone, template, headerImage });
  return { result, message: template.preview };
}

/** Logs the reply as a SentMessage; a failed one shows in the Messages tab to resend. */
export async function recordRsvpReply(guest: RsvpReplyGuest, { result, message }: RsvpReplyAttempt): Promise<void> {
  await prisma.sentMessage.create({
    data: {
      guestId: guest.id,
      invitationId: guest.invitationId,
      channel: "WHATSAPP",
      recipient: guest.phone,
      message,
      status: result.success ? "SENT" : "FAILED", // see src/lib/sent-message-status.ts
      messageId: result.messageId,
    },
  });
}
