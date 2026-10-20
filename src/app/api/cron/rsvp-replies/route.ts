import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { requireCronSecret } from "@/lib/cron-auth";
import { drainRsvpReplyQueue } from "@/lib/rsvp-reply-queue";

/**
 * Sends the RSVP replies that waited while WhatsApp was down
 * (src/lib/rsvp-reply-queue.ts), once it's back — meant to be hit every
 * 10–15 minutes by an external cron, like the other /api/cron/* routes.
 * Does nothing while WhatsApp is still down. The sending runs after the
 * response, since its pauses between messages can take many minutes; a run
 * already going isn't started twice.
 */
export async function POST(req: NextRequest) {
  const unauthorized = requireCronSecret(req);
  if (unauthorized) return unauthorized;

  const waiting = await prisma.queuedRsvpReply.count();
  if (waiting > 0) after(() => drainRsvpReplyQueue());
  return NextResponse.json({ waiting });
}
