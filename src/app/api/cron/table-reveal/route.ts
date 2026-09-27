import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendWhatsApp } from "@/lib/whatsapp";
import { buildTableRevealMessage } from "@/lib/table-reveal-notifications";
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
      showSeating: true,
      notifyGuestOnTableReveal: true,
      seatingRevealDate: { not: null },
    },
    select: {
      id: true,
      slug: true,
      brideName: true,
      groomName: true,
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
        tableName: guest.table.name,
        link,
      });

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
            data: { tableRevealNotifiedAt: now },
          }),
        ]);
        if (result.success) {
          notified++;
        } else {
          failed++;
        }
      } catch (error) {
        logError("Table Reveal Auto-Notify", error);
        failed++;
      }
    }
  }

  logInfo("Table Reveal Cron", `Notified ${notified} guest(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
