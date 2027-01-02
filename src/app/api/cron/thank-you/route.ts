import { NextRequest, NextResponse } from "next/server";
import { WHATSAPP_TEMPLATE_TYPES } from "@/lib/invitation-types";
import { prisma } from "@/lib/db";
import { sendAutoGuestMessage } from "@/lib/guest-auto-message";
import { manualThankYouCutoff, computeThankYouTriggerDate, isWithinThankYouWindow } from "@/lib/thank-you-notifications";
import { logInfo } from "@/lib/logger";
import { requireCronSecret } from "@/lib/cron-auth";
import { withPlanWhere } from "@/lib/plan-limits";
import { thankYouTemplate } from "@/lib/whatsapp-templates";

/**
 * Daily post-wedding thank-you check, meant to be hit once a day by an
 * external cron (Coolify scheduled task, cron-job.org, etc.) — same
 * no-in-process-scheduler pattern as the other /api/cron routes.
 *
 * For every invitation with thankYouEnabled whose eventDate + thankYouDaysAfter
 * is today (or up to THANK_YOU_GRACE_DAYS ago, so a missed run still sends),
 * WhatsApps every guest who confirmed, has a phone number and hasn't been
 * thanked yet the vitana_agradecimento template, and marks them so a later run or a
 * retry never double-sends. Guests the owner already messaged successfully
 * after the wedding day are skipped too: that message was their thank-you.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const now = new Date();

  const invitations = await prisma.invitation.findMany({
    where: {
      // A draft's guest links don't open.
      status: "PUBLISHED",
      thankYouEnabled: true,
      // Only types with approved WhatsApp templates (canSendWhatsAppTemplates).
      type: { in: WHATSAPP_TEMPLATE_TYPES },
      // On the shared app, only invitations with a plan (src/lib/plan-limits.ts).
      ...withPlanWhere(),
      eventDate: { not: null, lte: now },
    },
    select: {
      id: true,
      slug: true,
      brideName: true,
      groomName: true,
      nameOrder: true,
      eventDate: true,
      thankYouDaysAfter: true,
    },
  });

  let notified = 0;
  let failed = 0;

  for (const inv of invitations) {
    if (!inv.eventDate || !inv.slug) continue;
    if (!isWithinThankYouWindow(computeThankYouTriggerDate(inv.eventDate, inv.thankYouDaysAfter), now)) continue;

    const guests = await prisma.guest.findMany({
      where: {
        invitationId: inv.id,
        // The template thanks them for coming.
        status: "CONFIRMED",
        phone: { not: null },
        thankYouNotifiedAt: null,
        // Already thanked by hand since the wedding — see manualThankYouCutoff.
        sentMessages: { none: { status: "SENT", createdAt: { gte: manualThankYouCutoff(inv.eventDate) } } },
      },
      select: { id: true, name: true, phone: true, secondPhone: true, slug: true },
    });

    for (const guest of guests) {
      if (!guest.phone || !guest.slug) continue;
      const sent = await sendAutoGuestMessage({
        guestId: guest.id,
        invitationId: inv.id,
        phone: guest.phone,
        secondPhone: guest.secondPhone,
        template: thankYouTemplate(inv, guest),
        markField: "thankYouNotifiedAt",
        now,
        logLabel: "Thank-You Auto-Notify",
      });
      if (sent) notified++;
      else failed++;
    }
  }

  logInfo("Thank-You Cron", `Notified ${notified} guest(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
