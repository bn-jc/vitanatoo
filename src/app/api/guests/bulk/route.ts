import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateMozambicanPhone } from "@/lib/sms";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rawData = await req.json();
    const { invitationId, guests } = sanitizeObject(rawData) as { invitationId: string; guests: any[] };

    if (!invitationId) {
      return NextResponse.json({ error: "Missing invitationId" }, { status: 400 });
    }

    if (!guests || !Array.isArray(guests) || guests.length === 0) {
      return NextResponse.json({ error: "No guests provided" }, { status: 400 });
    }

    // Verify invitation ownership
    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId }
    });
    if (!invitation || invitation.userId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Validate all guest details on the server side first
    const validatedGuests: any[] = [];

    // Pre-fetch all tables for this invitation to match them by name
    const dbTables = await prisma.table.findMany({
      where: { invitationId }
    });
    const tablesMap = new Map<string, any>(dbTables.map((t: any) => [t.name.toLowerCase(), t]));

    const reservedSlugsThisBatch = new Set<string>();

    for (let i = 0; i < guests.length; i++) {
      const g = guests[i];
      const name = g.name ? String(g.name).trim() : "";
      if (!name) {
        return NextResponse.json({ error: `Linha ${i + 1}: O nome é obrigatório.` }, { status: 400 });
      }
      if (name.length < 2 || name.length > 100) {
        return NextResponse.json({ error: `Linha ${i + 1}: O nome deve ter entre 2 e 100 caracteres.` }, { status: 400 });
      }

      const count = parseInt(g.count) || 1;
      if (count < 1 || count > 30) {
        return NextResponse.json({ error: `Linha ${i + 1}: Quantidade de convidados inválida (1-30).` }, { status: 400 });
      }

      let phone = null;
      if (g.phone !== undefined && g.phone !== null && String(g.phone).trim() !== "") {
        const phoneValidation = validateMozambicanPhone(String(g.phone));
        if (!phoneValidation.valid) {
          return NextResponse.json({ error: `Linha ${i + 1} (${name}): ${phoneValidation.error}` }, { status: 400 });
        }
        phone = phoneValidation.cleanPhone;
      }

      const slug = await generateUniqueGuestSlug(invitationId, name, reservedSlugsThisBatch);
      reservedSlugsThisBatch.add(slug);

      validatedGuests.push({
        name,
        slug,
        phone,
        count,
        status: "PENDING",
        tableName: g.tableName ? String(g.tableName).trim() : null,
        message: g.message ? String(g.message).trim() : null,
      });
    }

    // Commit changes inside a transaction
    const results = await prisma.$transaction(async (tx: any) => {
      const finalGuests: any[] = [];
      const tablesToCreate = new Set<string>();

      // Check which tables need to be created
      for (const vg of validatedGuests) {
        if (vg.tableName) {
          const lowerName = vg.tableName.toLowerCase();
          if (!tablesMap.has(lowerName)) {
            tablesToCreate.add(vg.tableName);
          }
        }
      }

      // Create new tables dynamically in transaction
      for (const newTableName of tablesToCreate) {
        const createdTable = await tx.table.create({
          data: {
            invitationId,
            name: newTableName,
            capacity: 10
          }
        });
        tablesMap.set(newTableName.toLowerCase(), createdTable);
      }

      // Create guests
      for (const vg of validatedGuests) {
        let tableId = null;
        if (vg.tableName) {
          const tbl = tablesMap.get(vg.tableName.toLowerCase());
          if (tbl) tableId = tbl.id;
        }

        const createdGuest = await tx.guest.create({
          data: {
            invitationId,
            name: vg.name,
            slug: vg.slug,
            phone: vg.phone,
            count: vg.count,
            status: vg.status,
            tableId,
            message: vg.message,
          }
        });
        finalGuests.push(createdGuest);
      }

      return { finalGuests, updatedTables: Array.from(tablesMap.values()) };
    });

    return NextResponse.json(results);
  } catch (error: any) {
    console.error("Bulk upload error:", error);
    return NextResponse.json({ error: "Erro ao processar importação" }, { status: 500 });
  }
}
