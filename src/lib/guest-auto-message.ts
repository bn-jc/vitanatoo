import { prisma } from "@/lib/db";
import type { WhatsAppTemplate } from "@/lib/whatsapp";
import { anySent, sendTemplateToGuest, sentMessageRows } from "@/lib/whatsapp-guest-send";
import { logError } from "@/lib/logger";

/** The Guest column each automatic guest message marks once it has gone out, so it's never sent twice. */
export type GuestNotifiedField = "tableRevealNotifiedAt" | "rsvpReminderNotifiedAt" | "thankYouNotifiedAt";

export interface AutoGuestMessage {
  guestId: string;
  invitationId: string;
  phone: string;
  /** Their other number, if any: the message goes to both. */
  secondPhone?: string | null;
  /** The approved template it goes as; its text is what's logged. */
  template: WhatsAppTemplate;
  markField: GuestNotifiedField;
  now: Date;
  /** Names the job in the error log, e.g. "Thank-You Auto-Notify". */
  logLabel: string;
}

/**
 * The shared step of the automatic guest messages (POST /api/cron/
 * table-reveal, rsvp-reminder and thank-you): WhatsApps one guest (at both
 * their numbers, if they have two), logs the
 * attempt as a SentMessage and marks the guest, so a later run or a retry
 * never sends again. A failed send is marked too: the job doesn't keep
 * retrying a number that doesn't work, and the failure shows in the
 * Messages tab for the owner to retry by hand. Returns whether it was sent (to either number);
 * never throws.
 */
export async function sendAutoGuestMessage({ guestId, invitationId, phone, secondPhone, template, markField, now, logLabel }: AutoGuestMessage): Promise<boolean> {
  try {
    const sends = await sendTemplateToGuest({ phone, secondPhone }, { template });
    await prisma.$transaction([
      ...sentMessageRows({ guestId, invitationId, message: template.preview, sends }).map((data) => prisma.sentMessage.create({ data })),
      prisma.guest.update({
        where: { id: guestId },
        data: { [markField]: now },
      }),
    ]);
    return anySent(sends);
  } catch (error) {
    logError(logLabel, error);
    return false;
  }
}
