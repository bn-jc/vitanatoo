import type { Invitation as PrismaInvitation, Guest as PrismaGuest } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { WhatsAppTemplate } from "@/lib/whatsapp";
import { anySent, failedSends, sendTemplateToGuest, sentMessageRows, type GuestSend } from "@/lib/whatsapp-guest-send";
import { toClientInvitation } from "@/lib/db-utils";
import { logError } from "@/lib/logger";
import { peopleComing } from "@/lib/guests/attending";
import { confirmedTemplate, declinedTemplate } from "@/lib/whatsapp-templates";
import { renderConfirmationHeader } from "@/lib/whatsapp-header-image";
import { getSiteUrl } from "@/lib/site-url";

export type RsvpAnswer = "CONFIRMED" | "DECLINED";

/** What the reply needs of the guest (as they are now) and their invitation. */
export type RsvpReplyGuest = Pick<PrismaGuest, "id" | "name" | "slug" | "invitationId" | "count" | "attendingCount" | "companionNames"> & {
  phone: string;
  /** Their other number, if any: the reply goes to both. */
  secondPhone?: string | null;
  invitation: PrismaInvitation;
};

export interface RsvpReplyAttempt {
  /** Whether it reached the guest, at any of their numbers. */
  result: { success: boolean };
  /** How it went at each number. */
  sends: GuestSend[];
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
      return { result: { success: false }, sends: failedSends(guest), message: template.preview };
    }
  }
  const sends = await sendTemplateToGuest(guest, { template, headerImage });
  return { result: { success: anySent(sends) }, sends, message: template.preview };
}

/** Logs the reply as a SentMessage per number; a failed one shows in the Messages tab to resend. */
export async function recordRsvpReply(guest: RsvpReplyGuest, { sends, message }: RsvpReplyAttempt): Promise<void> {
  for (const data of sentMessageRows({ guestId: guest.id, invitationId: guest.invitationId, message, sends })) {
    await prisma.sentMessage.create({ data });
  }
}
