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

    // Pre-fetch all tables for this invitation to match them by name
    const dbTables = await prisma.table.findMany({
      where: { invitationId }
    });
    const tablesMap = new Map<string, any>(dbTables.map((t: any) => [t.name.toLowerCase(), t]));

    // Pre-fetch existing guests for this invitation — a row carrying an `id`
    // is an update (from the export -> edit -> reimport flow), and must be
    // one of this invitation's own guests, never an id borrowed from
    // elsewhere in a hand-edited file.
    const existingGuests = await prisma.guest.findMany({ where: { invitationId } });
    const existingGuestsById = new Map<string, any>(existingGuests.map((g: any) => [g.id, g]));

    const ALLOWED_STATUSES = ["PENDING", "CONFIRMED", "DECLINED"];

    // Validate all guest details on the server side first
    const validatedCreates: any[] = [];
    const validatedUpdates: any[] = [];
    const reservedSlugsThisBatch = new Set<string>();

    for (let i = 0; i < guests.length; i++) {
      const g = guests[i];
      const id = g.id ? String(g.id).trim() : null;
      const existing = id ? existingGuestsById.get(id) : null;
      if (id && !existing) {
        return NextResponse.json({ error: `Linha ${i + 1}: convidado com ID "${id}" não encontrado neste convite.` }, { status: 400 });
      }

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

      // A blank cell means "0 children" — the export always writes a number here.
      let childrenCount = 0;
      if (g.childrenCount !== undefined && g.childrenCount !== null && String(g.childrenCount).trim() !== "") {
        const childrenCountNum = Number(g.childrenCount);
        if (!Number.isInteger(childrenCountNum) || childrenCountNum < 0 || childrenCountNum > count) {
          return NextResponse.json({ error: `Linha ${i + 1} (${name}): Número de crianças inválido (não pode exceder o nº de pessoas).` }, { status: 400 });
        }
        childrenCount = childrenCountNum;
      }

      let status: string | null = null;
      if (g.status !== undefined && g.status !== null && String(g.status).trim() !== "") {
        const statusUpper = String(g.status).trim().toUpperCase();
        if (!ALLOWED_STATUSES.includes(statusUpper)) {
          return NextResponse.json({ error: `Linha ${i + 1} (${name}): Estado de confirmação inválido.` }, { status: 400 });
        }
        status = statusUpper;
      }

      // A row's table/message cells are the row's full desired state (this is a
      // spreadsheet round-trip, not a partial patch) — a blank cell clears the field.
      const tableName = g.tableName ? String(g.tableName).trim() : null;
      const message = g.message ? String(g.message).trim() : null;

      if (existing) {
        // A blank Status cell leaves the guest's current confirmation status alone,
        // so accidentally clearing that column can't silently revert an RSVP.
        validatedUpdates.push({ id, name, phone, count, childrenCount, status: status ?? existing.status, tableName, message });
      } else {
        const slug = await generateUniqueGuestSlug(invitationId, name, reservedSlugsThisBatch);
        reservedSlugsThisBatch.add(slug);
        validatedCreates.push({ name, slug, phone, count, childrenCount, status: status ?? "PENDING", tableName, message });
      }
    }

    // Commit changes inside a transaction
    const results = await prisma.$transaction(async (tx: any) => {
      const createdGuests: any[] = [];
      const updatedGuests: any[] = [];
      const tablesToCreate = new Set<string>();

      // Check which tables need to be created
      for (const vg of [...validatedCreates, ...validatedUpdates]) {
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

      const resolveTableId = (tableName: string | null) => {
        if (!tableName) return null;
        const tbl = tablesMap.get(tableName.toLowerCase());
        return tbl ? tbl.id : null;
      };

      // Create new guests
      for (const vg of validatedCreates) {
        const createdGuest = await tx.guest.create({
          data: {
            invitationId,
            name: vg.name,
            slug: vg.slug,
            phone: vg.phone,
            count: vg.count,
            childrenCount: vg.childrenCount,
            status: vg.status,
            tableId: resolveTableId(vg.tableName),
            message: vg.message,
          }
        });
        createdGuests.push(createdGuest);
      }

      // Update existing guests — name/tableName can change, but the slug is
      // never regenerated on rename (stable, already-shared invite links).
      for (const vg of validatedUpdates) {
        const updatedGuest = await tx.guest.update({
          where: { id: vg.id },
          data: {
            name: vg.name,
            phone: vg.phone,
            count: vg.count,
            childrenCount: vg.childrenCount,
            status: vg.status,
            tableId: resolveTableId(vg.tableName),
            message: vg.message,
          },
        });
        updatedGuests.push(updatedGuest);
      }

      return { createdGuests, updatedGuests, updatedTables: Array.from(tablesMap.values()) };
    });

    return NextResponse.json(results);
  } catch (error: any) {
    console.error("Bulk upload error:", error);
    return NextResponse.json({ error: "Erro ao processar importação" }, { status: 500 });
  }
}
