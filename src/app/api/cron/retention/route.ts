import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/cron-auth";
import { retentionApplies, runRetention } from "@/lib/retention-server";

/**
 * Deletes the invitations whose retention has ended (src/lib/retention.ts:
 * how long after the event depends on the plan), emailing each owner
 * RETENTION_EMAIL_DAYS before — meant to be hit once a day by an
 * external cron, like the other /api/cron/* routes. The shared app only:
 * elsewhere it does nothing.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;
  if (!retentionApplies()) return NextResponse.json({ skipped: true, warned: 0, deleted: 0, failed: 0 });

  const result = await runRetention();
  return NextResponse.json(result);
}
