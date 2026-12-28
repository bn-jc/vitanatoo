import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { tablesRefusal } from "@/lib/plan-limits";
import { seatsTaken } from "@/lib/guests/attending";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const invitationId = searchParams.get("invitationId");
  
  if (!invitationId) return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });

  try {
    const [tables, seats] = await Promise.all([
      prisma.table.findMany({
        where: { invitationId },
        orderBy: { name: 'asc' }
      }),
      // How many people sit at each table, for the guest's seat map: a count
      // per table, never who.
      prisma.guest.findMany({
        where: { invitationId, tableId: { not: null }, status: { not: "DECLINED" } },
        select: { tableId: true, status: true, count: true, attendingCount: true },
      }),
    ]);
    return NextResponse.json(tables.map((t) => ({ ...t, seated: seatsTaken(seats.filter((s) => s.tableId === t.id)) })));
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData);

    // Validate ownership of the invitation
    if (!data.invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }
    const invitation = await prisma.invitation.findUnique({
      where: { id: data.invitationId }
    });
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    const noTables = invitation && tablesRefusal(invitation);
    if (noTables) return NextResponse.json(noTables, { status: 403 });

    // `seated` is computed by GET, not a column.
    delete data.seated;
    const table = await prisma.table.create({ data });
    return NextResponse.json(table);
  } catch {
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
