import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * GET /api/guests/:id/is-test
 *
 * Public endpoint (no auth required) that returns whether the given guest
 * is the "test guest" for their invitation — defined as the oldest (first-created)
 * guest on an unpaid invitation.
 *
 * This avoids the previous anti-pattern of fetching the entire guest list
 * client-side just to determine test-guest status.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const guest = await prisma.guest.findUnique({
      where: { id },
      select: {
        id: true,
        invitationId: true,
        createdAt: true,
        invitation: {
          select: { isPaid: true }
        }
      }
    });

    if (!guest) {
      return NextResponse.json({ isTest: false });
    }

    // Test guest only matters for unpaid invitations
    if (guest.invitation.isPaid) {
      return NextResponse.json({ isTest: false });
    }

    // The test guest is the oldest (first-created) guest on this invitation
    const oldest = await prisma.guest.findFirst({
      where: { invitationId: guest.invitationId },
      orderBy: { createdAt: "asc" },
      select: { id: true }
    });

    return NextResponse.json({ isTest: oldest?.id === id });
  } catch {
    return NextResponse.json({ isTest: false });
  }
}
