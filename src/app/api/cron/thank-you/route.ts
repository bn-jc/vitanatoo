import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendWhatsApp } from "@/lib/whatsapp";
import { getMessagePreview } from "@/lib/invitations";
import { formatCoupleNames } from "@/lib/guests/messageTemplates";
import {
  DEFAULT_THANK_YOU_TEMPLATE,
  computeThankYouTriggerDate,
  isWithinThankYouWindow,
  statusesForAudience,
} from "@/lib/thank-you-notifications";
import { logError, logInfo } from "@/lib/logger";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Daily post-wedding thank-you check, meant to be hit once a day by an
 * external cron (Coolify scheduled task, cron-job.org, etc.) — same
 * no-in-process-scheduler pattern as the other /api/cron routes.
 *
 * For every invitation with thankYouEnabled whose eventDate + thankYouDaysAfter
 * is today (or up to THANK_YOU_GRACE_DAYS ago, so a missed run still sends),
 * WhatsApps every guest in thankYouAudience who has a phone number and hasn't
 * been thanked yet, using thankYouTemplate, and marks them so a later run or a
 * retry never double-sends.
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
      thankYouEnabled: true,
      eventDate: { not: null, lte: now },
    },
    select: {
      id: true,
      slug: true,
      brideName: true,
      groomName: true,
      eventDate: true,
      thankYouDaysAfter: true,
      thankYouAudience: true,
      thankYouTemplate: true,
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
        status: { in: statusesForAudience(inv.thankYouAudience) },
        phone: { not: null },
        thankYouNotifiedAt: null,
      },
      select: { id: true, name: true, phone: true, slug: true, count: true },
    });

    const casal = formatCoupleNames(inv.groomName, inv.brideName);
    const template = inv.thankYouTemplate?.trim() || DEFAULT_THANK_YOU_TEMPLATE;

    for (const guest of guests) {
      if (!guest.phone || !guest.slug) continue;

      const message = getMessagePreview(template, guest.name, guest.slug, appUrl, inv.slug, casal, guest.count);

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
            data: { thankYouNotifiedAt: now },
          }),
        ]);
        if (result.success) {
          notified++;
        } else {
          failed++;
        }
      } catch (error) {
        logError("Thank-You Auto-Notify", error);
        failed++;
      }
    }
  }

  logInfo("Thank-You Cron", `Notified ${notified} guest(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
