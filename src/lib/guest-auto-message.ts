import { prisma } from "@/lib/db";
import { sendWhatsAppTemplate, type WhatsAppTemplate } from "@/lib/whatsapp";
import { logError } from "@/lib/logger";

/** The Guest column each automatic guest message marks once it has gone out, so it's never sent twice. */
export type GuestNotifiedField = "tableRevealNotifiedAt" | "rsvpReminderNotifiedAt" | "thankYouNotifiedAt";

export interface AutoGuestMessage {
  guestId: string;
  invitationId: string;
  phone: string;
  /** The approved template it goes as; its text is what's logged. */
  template: WhatsAppTemplate;
  markField: GuestNotifiedField;
  now: Date;
  /** Names the job in the error log, e.g. "Thank-You Auto-Notify". */
  logLabel: string;
}

/**
 * The shared step of the automatic guest messages (POST /api/cron/
 * table-reveal, rsvp-reminder and thank-you): WhatsApps one guest, logs the
 * attempt as a SentMessage and marks the guest, so a later run or a retry
 * never sends again. A failed send is marked too: the job doesn't keep
 * retrying a number that doesn't work, and the failure shows in the
 * Messages tab for the owner to retry by hand. Returns whether it was sent;
 * never throws.
 */
export async function sendAutoGuestMessage({ guestId, invitationId, phone, template, markField, now, logLabel }: AutoGuestMessage): Promise<boolean> {
  try {
    const result = await sendWhatsAppTemplate({ recipient: phone, template });
    await prisma.$transaction([
      prisma.sentMessage.create({
        data: {
          guestId,
          invitationId,
          channel: "WHATSAPP",
          recipient: phone,
          message: template.preview,
          status: result.success ? "SENT" : "FAILED", // see src/lib/sent-message-status.ts
          messageId: result.messageId,
        },
      }),
      prisma.guest.update({
        where: { id: guestId },
        data: { [markField]: now },
      }),
    ]);
    return result.success;
  } catch (error) {
    logError(logLabel, error);
    return false;
  }
}
