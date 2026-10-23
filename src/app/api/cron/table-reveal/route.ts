import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendAutoGuestMessage } from "@/lib/guest-auto-message";
import { isSameUtcDay } from "@/lib/date-utils";
import { buildTableRevealMessage } from "@/lib/table-reveal-notifications";
import { logInfo } from "@/lib/logger";
import { getSiteUrl } from "@/lib/site-url";
import { requireCronSecret } from "@/lib/cron-auth";
import { infoTemplate } from "@/lib/whatsapp-meta-templates";

/**
 * Daily table-reveal check, meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.) — this app is a long-running
 * Docker/Node server with no in-process scheduler (see AGENTS.md §3).
 *
 * For every invitation with the seating map on whose seatingRevealDate lands
 * on today (UTC calendar day), WhatsApps every guest who has a table
 * assigned, a phone number, and hasn't been notified yet — and marks them so
 * a later run on the same day (or a retry) never double-sends.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const now = new Date();
  const appUrl = getSiteUrl();

  const invitations = await prisma.invitation.findMany({
    where: {
      showSeating: true,
      notifyGuestOnTableReveal: true,
      seatingRevealDate: { not: null },
    },
    select: {
      id: true,
      slug: true,
      brideName: true,
      groomName: true,
      nameOrder: true,
      seatingRevealDate: true,
      guests: {
        where: { tableId: { not: null }, phone: { not: null }, tableRevealNotifiedAt: null },
        select: {
          id: true,
          name: true,
          phone: true,
          slug: true,
          table: { select: { name: true } },
        },
      },
    },
  });

  let notified = 0;
  let failed = 0;

  for (const inv of invitations) {
    if (!inv.seatingRevealDate || !isSameUtcDay(inv.seatingRevealDate, now)) continue;
    if (!inv.slug) continue; // unreachable invitation, nothing to link to

    for (const guest of inv.guests) {
      if (!guest.phone || !guest.table || !guest.slug) continue;

      const link = `${appUrl}/${inv.slug}/${guest.slug}`;
      const message = buildTableRevealMessage({
        guestName: guest.name,
        brideName: inv.brideName,
        groomName: inv.groomName,
        nameOrder: inv.nameOrder,
        tableName: guest.table.name,
        link,
      });

      const sent = await sendAutoGuestMessage({
        guestId: guest.id,
        invitationId: inv.id,
        phone: guest.phone,
        message,
        template: infoTemplate(inv, guest, "table", guest.table.name),
        markField: "tableRevealNotifiedAt",
        now,
        logLabel: "Table Reveal Auto-Notify",
      });
      if (sent) notified++;
      else failed++;
    }
  }

  logInfo("Table Reveal Cron", `Notified ${notified} guest(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
