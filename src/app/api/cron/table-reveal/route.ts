import { NextRequest, NextResponse } from "next/server";
import { WHATSAPP_TEMPLATE_TYPES } from "@/lib/invitation-types";
import { prisma } from "@/lib/db";
import { sendAutoGuestMessage } from "@/lib/guest-auto-message";
import { isSameUtcDay } from "@/lib/date-utils";
import { logInfo } from "@/lib/logger";
import { requireCronSecret } from "@/lib/cron-auth";
import { withPlanWhere } from "@/lib/plan-limits";
import { infoTemplate } from "@/lib/whatsapp-templates";

/**
 * Daily table-reveal check, meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.) — this app is a long-running
 * Docker/Node server with no in-process scheduler (see AGENTS.md §3).
 *
 * For every invitation with the seating map on whose seatingRevealDate lands
 * on today (UTC calendar day), WhatsApps every guest who has a table
 * assigned, a phone number, and hasn't been notified yet (the
 * vitana_informacao_convidado template, with their table) — and marks them so
 * a later run on the same day (or a retry) never double-sends.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const now = new Date();

  const invitations = await prisma.invitation.findMany({
    where: {
      // A draft's guest links don't open.
      status: "PUBLISHED",
      showSeating: true,
      // Only types with approved WhatsApp templates (canSendWhatsAppTemplates).
      type: { in: WHATSAPP_TEMPLATE_TYPES },
      // On the shared app, only invitations with a plan (src/lib/plan-limits.ts).
      ...withPlanWhere(),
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
          secondPhone: true,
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

      const sent = await sendAutoGuestMessage({
        guestId: guest.id,
        invitationId: inv.id,
        phone: guest.phone,
        secondPhone: guest.secondPhone,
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
