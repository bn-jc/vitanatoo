import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendWhatsApp } from "@/lib/whatsapp";
import { getMessagePreview } from "@/lib/invitations";
import { DEFAULT_NUDGE_TEMPLATE, formatCoupleNames } from "@/lib/guests/messageTemplates";
import { computeReminderTriggerDate } from "@/lib/rsvp-reminder-notifications";
import { logError, logInfo } from "@/lib/logger";
import { getSiteUrl } from "@/lib/site-url";

function isSameUtcDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

/**
 * Daily RSVP-reminder check, meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.) — same no-in-process-scheduler
 * pattern as POST /api/cron/table-reveal and POST /api/cron/countdown (see
 * AGENTS.md §3).
 *
 * For every invitation with rsvpReminderEnabled and an rsvpDeadlineDate
 * landing RSVP_REMINDER_DAYS_BEFORE days from today (UTC calendar day),
 * WhatsApps every still-PENDING guest who has a phone number and hasn't
 * already been reminded, using the invitation's nudgeTemplate — the same
 * template the Messages tab's manual "Nudge" send uses — and marks them so
 * a later run on the same day (or a retry) never double-sends.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET não está configurado." }, { status: 500 });
  }
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const now = new Date();
  const appUrl = getSiteUrl();

  const invitations = await prisma.invitation.findMany({
    where: {
      rsvpReminderEnabled: true,
      rsvpDeadlineDate: { not: null },
    },
    select: {
      id: true,
      slug: true,
      brideName: true,
      groomName: true,
      rsvpDeadlineDate: true,
      nudgeTemplate: true,
      guests: {
        where: { status: "PENDING", phone: { not: null }, rsvpReminderNotifiedAt: null },
        select: { id: true, name: true, phone: true, slug: true, count: true },
      },
    },
  });

  let notified = 0;
  let failed = 0;

  for (const inv of invitations) {
    if (!inv.rsvpDeadlineDate || !isSameUtcDay(computeReminderTriggerDate(inv.rsvpDeadlineDate), now)) continue;
    if (!inv.slug) continue; // unreachable invitation, nothing to link to

    const casal = formatCoupleNames(inv.groomName, inv.brideName);

    for (const guest of inv.guests) {
      if (!guest.phone || !guest.slug) continue;

      const message = getMessagePreview(
        inv.nudgeTemplate || DEFAULT_NUDGE_TEMPLATE,
        guest.name,
        guest.slug,
        appUrl,
        inv.slug,
        casal,
        guest.count
      );

      try {
        const result = await sendWhatsApp({ recipient: guest.phone, message });
        await prisma.$transaction([
          prisma.sentMessage.create({
            data: {
              guestId: guest.id,
              invitationId: inv.id,
              channel: "WHATSAPP",
              recipient: guest.phone,
              message,
              status: result.success ? "SENT" : "FAILED", // provider-agnostic; see src/lib/sent-message-status.ts
              messageId: result.messageId,
            },
          }),
          prisma.guest.update({
            where: { id: guest.id },
            data: { rsvpReminderNotifiedAt: now },
          }),
        ]);
        if (result.success) {
          notified++;
        } else {
          failed++;
        }
      } catch (error) {
        logError("RSVP Reminder Auto-Notify", error);
        failed++;
      }
    }
  }

  logInfo("RSVP Reminder Cron", `Notified ${notified} guest(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
