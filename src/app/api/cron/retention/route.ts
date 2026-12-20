import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/cron-auth";
import { deleteExpiredInvitations, retentionApplies } from "@/lib/retention-server";

/**
 * Deletes the invitations whose retention has ended (src/lib/retention.ts:
 * RETENTION_MONTHS after their event, never before the dashboard's notice
 * has had RETENTION_WARNING_DAYS) — meant to be hit once a day by an
 * external cron, like the other /api/cron/* routes. The shared app only:
 * elsewhere it does nothing.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;
  if (!retentionApplies()) return NextResponse.json({ skipped: true, deleted: 0, failed: 0 });

  const result = await deleteExpiredInvitations();
  return NextResponse.json(result);
}
