import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendWhatsApp } from "@/lib/whatsapp";
import { buildCountdownMessage, computeDaysRemaining } from "@/lib/countdown-notifications";
import { logError, logInfo } from "@/lib/logger";

function isSameUtcDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

/**
 * Daily "days left until the wedding" WhatsApp, sent to the couple
 * themselves (not a guest) — meant to be hit once a day by an external cron
 * (Coolify scheduled task, cron-job.org, etc.), same pattern as
 * POST /api/cron/table-reveal (see AGENTS.md §3 — this app has no
 * in-process scheduler).
 *
 * For every invitation with countdownReminderEnabled, an eventDate that
 * hasn't passed yet, and at least one recipient phone configured, WhatsApps
 * every recipient the day's countdown message and marks the invitation so a
 * later run on the same day (or a retry) never double-sends.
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
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const invitations = await prisma.invitation.findMany({
    where: {
      countdownReminderEnabled: true,
      eventDate: { gte: startOfToday },
      countdownRecipientPhones: { not: null },
    },
    select: {
      id: true,
      brideName: true,
      groomName: true,
      eventDate: true,
      countdownRecipientPhones: true,
      countdownReminderTemplate: true,
      countdownLastSentAt: true,
    },
  });

  let notified = 0;
  let failed = 0;

  for (const inv of invitations) {
    if (!inv.eventDate) continue;
    if (inv.countdownLastSentAt && isSameUtcDay(inv.countdownLastSentAt, now)) continue;

    let recipients: string[] = [];
    try {
      const parsed = JSON.parse(inv.countdownRecipientPhones || "[]");
      if (Array.isArray(parsed)) recipients = parsed.filter((p): p is string => typeof p === "string" && p.trim() !== "");
    } catch {
      recipients = [];
    }
    if (recipients.length === 0) continue;

    const daysRemaining = computeDaysRemaining(inv.eventDate, now);
    const message = buildCountdownMessage({
      brideName: inv.brideName,
      groomName: inv.groomName,
      eventDate: inv.eventDate,
      daysRemaining,
      template: inv.countdownReminderTemplate,
    });

    for (const recipient of recipients) {
      try {
        const result = await sendWhatsApp({ recipient, message });
        if (result.success) {
          notified++;
        } else {
          failed++;
        }
      } catch (error) {
        logError("Countdown Reminder Auto-Notify", error);
        failed++;
      }
    }

    await prisma.invitation.update({
      where: { id: inv.id },
      data: { countdownLastSentAt: now },
    });
  }

  logInfo("Countdown Reminder Cron", `Notified ${notified} recipient(s), ${failed} failure(s).`);
  return NextResponse.json({ notified, failed });
}
