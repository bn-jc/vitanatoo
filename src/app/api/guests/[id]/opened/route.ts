import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { isBotUserAgent } from "@/lib/link-preview-bot";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";

/** Visits counted per IP per minute: a guest opens one link at a time. */
const OPENS_PER_MINUTE = 10;

/**
 * A guest opened their invitation: called once per browser tab session by
 * the page itself (useCountGuestOpen), so link previews (WhatsApp & co. don't
 * run the page) and reloads don't count. Not the owner checking a guest's
 * link (every logged-in user is the owner), nor a script or crawler.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!checkRateLimit(getClientIp(req), "guest-opened", OPENS_PER_MINUTE)) {
    return new NextResponse(null, { status: 429 });
  }
  if (isBotUserAgent(req.headers.get("user-agent")) || (await getSession())) {
    return new NextResponse(null, { status: 204 });
  }
  try {
    // updateMany: an unknown id updates nothing instead of throwing.
    await prisma.guest.updateMany({
      where: { id },
      data: { openedCount: { increment: 1 }, lastOpenedAt: new Date() },
    });
  } catch (error) {
    // A database hiccup: nothing for the guest to do about it.
    logError("Guest opened", error);
  }
  return new NextResponse(null, { status: 204 });
}
