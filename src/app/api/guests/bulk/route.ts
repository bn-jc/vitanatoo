import { NextRequest, NextResponse } from "next/server";
import type { Prisma, Guest, Table, GuestGroup } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireSession, checkOwnership } from "@/lib/apiAuth";
import { sanitizeObject } from "@/lib/sanitize";
import { validateGuestPhone } from "@/lib/phone";
import { normalizeGuestPhones } from "@/lib/guest-phones";
import { generateUniqueGuestSlug } from "@/lib/guests/generateGuestSlug";
import { validateGroupName, sameGroupName } from "@/lib/guests/groups";
import { logError } from "@/lib/logger";
import { normalizeAttendingCount, peopleComing } from "@/lib/guests/attending";
import { serializeCompanionNames } from "@/lib/companion-names";
import { PLAN_REQUIRED, guestLimitRefusal, tablesRefusal } from "@/lib/plan-limits";

interface ValidatedGuestRow {
  id?: string | null;
  name: string;
  slug?: string;
  phone: string | null;
  secondPhone: string | null;
  count: number;
  status: string;
  tableName: string | null;
  message: string | null;
  /** undefined: the file had no "Grupo" column, so the guest's group is left
   * alone; null: a blank cell, no group; otherwise the group's name. */
  groupName?: string | null;
  /** An update whose party shrank to (or below) how many said they're
   * coming: that answer becomes "everyone", as the guest drawer does. */
  resetAttending?: boolean;
  /** "Vêm" and "Acompanhantes", when the file has those columns (left
   * alone on an update when it doesn't). */
  attendingCount?: number | null;
  companionNames?: string | null;
}

export async function POST(req: NextRequest) {
  const { session, response: sessionError } = await requireSession();
  if (sessionError) return sessionError;

  try {
    const rawData = await req.json();
    const { invitationId, guests } = sanitizeObject(rawData) as { invitationId: string; guests: Record<string, unknown>[] };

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
    const ownershipError = checkOwnership(invitation?.userId, session);
    if (ownershipError) return ownershipError;

    // Pre-fetch all tables for this invitation to match them by name
    const dbTables = await prisma.table.findMany({
      where: { invitationId }
    });
    const tablesMap = new Map<string, Table>(dbTables.map((t) => [t.name.toLowerCase(), t]));

    // Pre-fetch existing guests for this invitation — a row carrying an `id`
    // is an update (from the export -> edit -> reimport flow), and must be
    // one of this invitation's own guests, never an id borrowed from
    // elsewhere in a hand-edited file.
    const existingGuests = await prisma.guest.findMany({ where: { invitationId } });
    const existingGuestsById = new Map<string, Guest>(existingGuests.map((g) => [g.id, g]));

    const ALLOWED_STATUSES = ["PENDING", "CONFIRMED", "DECLINED"];

    // Validate all guest details on the server side first
    const validatedCreates: ValidatedGuestRow[] = [];
    const validatedUpdates: ValidatedGuestRow[] = [];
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

      const count = parseInt(String(g.count)) || 1;
      if (count < 1 || count > 30) {
        return NextResponse.json({ error: `Linha ${i + 1}: Quantidade de convidados inválida (1-30).` }, { status: 400 });
      }

      const typedPhones: { phone: string | null; secondPhone: string | null } = { phone: null, secondPhone: null };
      for (const field of ["phone", "secondPhone"] as const) {
        const typed = g[field];
        if (typed === undefined || typed === null || String(typed).trim() === "") continue;
        const phoneValidation = validateGuestPhone(String(typed));
        if (!phoneValidation.valid) {
          return NextResponse.json({ error: `Linha ${i + 1} (${name}): ${phoneValidation.error}` }, { status: 400 });
        }
        typedPhones[field] = phoneValidation.cleanPhone;
      }
      // A file without the "Telefone 2" column leaves the guest's second number as it is.
      const { phone, secondPhone } = normalizeGuestPhones(typedPhones.phone, g.secondPhone === undefined ? existing?.secondPhone : typedPhones.secondPhone);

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

      // "Vêm" (blank = everyone) and "Acompanhantes", only when the file
      // has those columns: an older export without them changes neither.
      let attendingCount: number | null | undefined;
      if (g.attendingCount !== undefined) {
        attendingCount = normalizeAttendingCount(g.attendingCount, count);
        if (attendingCount === undefined) {
          return NextResponse.json({ error: `Linha ${i + 1} (${name}): "Vêm" deve ser de 1 a ${count}.` }, { status: 400 });
        }
      }
      let companionNames: string | null | undefined;
      if (g.companionNames !== undefined) {
        const coming = peopleComing({ count, attendingCount: attendingCount !== undefined ? attendingCount : existing?.attendingCount });
        companionNames = serializeCompanionNames(g.companionNames, coming);
        if (companionNames === undefined) {
          return NextResponse.json({ error: `Linha ${i + 1} (${name}): Acompanhantes inválidos (no máximo um por cada pessoa além do convidado que vem).` }, { status: 400 });
        }
      }

      let groupName: string | null | undefined;
      if (g.groupName !== undefined && g.groupName !== null) {
        if (String(g.groupName).trim() === "") {
          groupName = null;
        } else {
          const validated = validateGroupName(String(g.groupName));
          if ("error" in validated) {
            return NextResponse.json({ error: `Linha ${i + 1} (${name}): ${validated.error}` }, { status: 400 });
          }
          groupName = validated.name;
        }
      }

      if (existing) {
        // A blank Status cell leaves the guest's current confirmation status alone,
        // so accidentally clearing that column can't silently revert an RSVP.
        const resetAttending = attendingCount === undefined && existing.attendingCount != null && existing.attendingCount >= count;
        validatedUpdates.push({ id, name, phone, secondPhone, count, status: status ?? existing.status, tableName, message, resetAttending, attendingCount, companionNames, groupName });
      } else {
        const slug = await generateUniqueGuestSlug(invitationId, name, reservedSlugsThisBatch);
        reservedSlugsThisBatch.add(slug);
        validatedCreates.push({ name, slug, phone, secondPhone, count, status: status ?? "PENDING", tableName, message, attendingCount, companionNames, groupName });
      }
    }

    // The plan's people-per-invitation limit (shared app only): the new
    // guests plus the updated ones at their new party sizes.
    const changedPeople = [...validatedCreates, ...validatedUpdates].reduce((sum, vg) => sum + vg.count, 0);
    const overLimit = await guestLimitRefusal(invitationId, changedPeople, validatedUpdates.map((vg) => vg.id as string));
    if (overLimit) return NextResponse.json(overLimit, { status: 403 });

    // A table the file names is created below; the free plan has none.
    const newTable = [...validatedCreates, ...validatedUpdates].find((vg) => vg.tableName && !tablesMap.has(vg.tableName.toLowerCase()));
    if (newTable && invitation && tablesRefusal(invitation)) {
      return NextResponse.json({ error: `O ficheiro tem mesas ("${newTable.tableName}"), que fazem parte dos planos pagos. Deixe a coluna Mesa vazia e importe outra vez.`, code: PLAN_REQUIRED }, { status: 403 });
    }

    // Groups are only looked up when the file has a "Grupo" column at all.
    const usesGroups = [...validatedCreates, ...validatedUpdates].some((vg) => vg.groupName !== undefined);
    const groups: GuestGroup[] = usesGroups ? await prisma.guestGroup.findMany({ where: { invitationId } }) : [];

    // Commit changes inside a transaction
    const results = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const createdGuests: Guest[] = [];
      const updatedGuests: Guest[] = [];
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

      // Like tables, a group named in the file that doesn't exist yet is
      // created, matched by name ignoring case ("amigos" is "Amigos").
      for (const vg of [...validatedCreates, ...validatedUpdates]) {
        if (vg.groupName && !groups.some((grp) => sameGroupName(grp.name, vg.groupName as string))) {
          groups.push(await tx.guestGroup.create({ data: { invitationId, name: vg.groupName } }));
        }
      }

      // undefined (no "Grupo" column) leaves groupId out of the write entirely.
      const groupData = (groupName: string | null | undefined) => {
        if (groupName === undefined) return {};
        if (groupName === null) return { groupId: null };
        return { groupId: groups.find((grp) => sameGroupName(grp.name, groupName))?.id ?? null };
      };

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
            secondPhone: vg.secondPhone,
            count: vg.count,
            status: vg.status,
            tableId: resolveTableId(vg.tableName),
            message: vg.message,
            attendingCount: vg.attendingCount ?? null,
            companionNames: vg.companionNames ?? null,
            ...groupData(vg.groupName),
          }
        });
        createdGuests.push(createdGuest);
      }

      // Update existing guests — name/tableName can change, but the slug is
      // never regenerated on rename (stable, already-shared invite links).
      for (const vg of validatedUpdates) {
        const updatedGuest = await tx.guest.update({
          // Always set: validatedUpdates rows only exist because `existing`
          // was found by this exact non-null id, above.
          where: { id: vg.id as string },
          data: {
            name: vg.name,
            phone: vg.phone,
            secondPhone: vg.secondPhone,
            count: vg.count,
            status: vg.status,
            tableId: resolveTableId(vg.tableName),
            message: vg.message,
            ...groupData(vg.groupName),
            ...(vg.resetAttending ? { attendingCount: null } : {}),
            ...(vg.attendingCount !== undefined ? { attendingCount: vg.attendingCount } : {}),
            ...(vg.companionNames !== undefined ? { companionNames: vg.companionNames } : {}),
          },
        });
        updatedGuests.push(updatedGuest);
      }

      return {
        createdGuests,
        updatedGuests,
        updatedTables: Array.from(tablesMap.values()),
        ...(usesGroups ? { updatedGroups: groups } : {}),
      };
    });

    return NextResponse.json(results);
  } catch (error) {
    logError("Bulk guest import", error);
    return NextResponse.json({ error: "Erro ao processar importação" }, { status: 500 });
  }
}
