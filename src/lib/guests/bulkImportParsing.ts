import { validateMZPhoneClient } from "@/lib/guests/phoneValidation";

export interface ParsedGuestRow {
  id?: string;
  name: string;
  phone: string;
  count: number;
  childrenCount?: number;
  tableName: string;
  status?: string;
  message: string;
}

export interface ParseGuestRowsResult {
  guests: ParsedGuestRow[];
  errors: string[];
  warnings: string[];
}

/** Column order used by both the blank template and the "export current guests" file. */
export const GUEST_EXPORT_HEADERS = ["ID", "Nome", "Link", "Telefone", "Pessoas", "Crianças", "Mesa", "Status", "Mensagem"];

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  DECLINED: "Recusado",
};

const STATUS_BY_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(STATUS_LABELS).map(([code, label]) => [normalizeHeader(label), code])
);

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .trim()
    .toLowerCase();
}

/** Maps a normalized header label to the ParsedGuestRow field it fills. */
const HEADER_FIELD_MAP: Record<string, keyof ParsedGuestRow> = {
  id: "id",
  nome: "name",
  telefone: "phone",
  telemovel: "phone",
  pessoas: "count",
  criancas: "childrenCount",
  mesa: "tableName",
  status: "status",
  mensagem: "message",
};

// Legacy fixed layout when there's no recognized header row: Nome, Telefone,
// Pessoas, Mesa, Mensagem (indices 0-4) — see the `cell()` closure below.

function buildColumnMap(headerRow: unknown[]): Map<number, keyof ParsedGuestRow> {
  const map = new Map<number, keyof ParsedGuestRow>();
  headerRow.forEach((cell, idx) => {
    const field = HEADER_FIELD_MAP[normalizeHeader(cell ? String(cell) : "")];
    if (field) map.set(idx, field);
  });
  return map;
}

export function parseGuestRows(rows: unknown[][]): ParseGuestRowsResult {
  // "Nome" can be any column (the export puts ID first), so scan the whole
  // row rather than just cell 0.
  const hasHeaderRow = (rows[0] ?? []).some((c) => c && String(c).toLowerCase().includes("nome"));
  const startIndex = hasHeaderRow ? 1 : 0;
  const columnMap = hasHeaderRow ? buildColumnMap(rows[0]) : null;

  const parsedGuests: ParsedGuestRow[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  for (let i = startIndex; i < rows.length; i++) {
    const row = (rows[i] as unknown[]) || [];
    if (row.length === 0) continue;

    const cell = (field: keyof ParsedGuestRow, legacyIndex: number): string => {
      if (columnMap) {
        for (const [idx, mappedField] of columnMap) {
          if (mappedField === field) return row[idx] ? String(row[idx]).trim() : "";
        }
        return "";
      }
      return row[legacyIndex] ? String(row[legacyIndex]).trim() : "";
    };

    const id = cell("id", -1);
    const name = cell("name", 0);
    const phone = cell("phone", 1);
    const countStr = cell("count", 2);
    const childrenStr = cell("childrenCount", -1);
    const tableName = cell("tableName", 3);
    const statusRaw = cell("status", -1);
    const message = cell("message", 4);

    // Skip completely empty lines
    if (!name && !phone && !countStr && !tableName && !message && !id) {
      continue;
    }

    const lineNum = i + 1;

    if (!name) {
      errors.push(`Linha ${lineNum}: O nome do convidado é obrigatório.`);
      continue;
    }

    if (name.length < 2 || name.length > 100) {
      errors.push(
        `Linha ${lineNum} (${name}): O nome deve ter entre 2 e 100 caracteres.`
      );
    }

    const count = parseInt(countStr) || 1;
    if (isNaN(count) || count < 1 || count > 30) {
      errors.push(
        `Linha ${lineNum} (${name}): A quantidade de pessoas "${countStr}" é inválida (deve ser entre 1 e 30).`
      );
    }

    if (phone) {
      const phoneErr = validateMZPhoneClient(phone);
      if (phoneErr) {
        errors.push(`Linha ${lineNum} (${name}): ${phoneErr}`);
      }
    }

    let childrenCount: number | undefined;
    if (childrenStr) {
      const parsedChildren = parseInt(childrenStr);
      if (isNaN(parsedChildren) || parsedChildren < 0 || parsedChildren > count) {
        errors.push(`Linha ${lineNum} (${name}): O número de crianças "${childrenStr}" é inválido (não pode exceder o nº de pessoas).`);
      } else {
        childrenCount = parsedChildren;
      }
    }

    let status: string | undefined;
    if (statusRaw) {
      status = STATUS_BY_LABEL[normalizeHeader(statusRaw)] ?? (
        ["PENDING", "CONFIRMED", "DECLINED"].includes(statusRaw.toUpperCase()) ? statusRaw.toUpperCase() : undefined
      );
      if (!status) {
        errors.push(`Linha ${lineNum} (${name}): Estado "${statusRaw}" inválido (use Pendente, Confirmado ou Recusado).`);
      }
    }

    parsedGuests.push({
      ...(id ? { id } : {}),
      name,
      phone,
      count,
      ...(childrenCount !== undefined ? { childrenCount } : {}),
      tableName,
      ...(status ? { status } : {}),
      message,
    });
  }

  return { guests: parsedGuests, errors, warnings };
}

function toCsvCell(value: string | number): string {
  const str = String(value ?? "");
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function rowsToCsv(rows: (string | number)[][]): string {
  return rows.map((row) => row.map(toCsvCell).join(",")).join("\n");
}

export interface ExportableGuest {
  id: string;
  name: string;
  slug?: string | null;
  phone?: string | null;
  count: number;
  childrenCount?: number | null;
  tableId?: string | null;
  status: string;
  message?: string | null;
}

export interface ExportableTable {
  id: string;
  name: string;
  capacity?: number;
}

/**
 * Builds the header + data rows for the "export current guests" Excel
 * download. `baseUrl` is the invite base ("https://vitana.rsvp/{eventSlug}")
 * each guest's slug is appended to for the Link column — pass "" to leave
 * that column blank instead (e.g. no eventSlug available yet).
 */
export function buildGuestExportRows(guests: ExportableGuest[], tables: ExportableTable[], baseUrl = ""): (string | number)[][] {
  const tableNameById = new Map(tables.map((t) => [t.id, t.name]));
  const dataRows = guests.map((g) => [
    g.id,
    g.name,
    g.slug && baseUrl ? `${baseUrl}/${g.slug}` : "",
    g.phone ?? "",
    g.count,
    g.childrenCount ?? 0,
    (g.tableId && tableNameById.get(g.tableId)) || "",
    STATUS_LABELS[g.status] ?? g.status,
    g.message ?? "",
  ]);
  return [GUEST_EXPORT_HEADERS, ...dataRows];
}

/** 1-based row of the "Mesa | Capacidade | ..." header within the
 * `buildTableManagementRows` sheet — the 5 summary lines above it are always
 * present, so this stays fixed regardless of guest/table counts. The table
 * data rows that follow (one per table) are what the occupancy chart plots. */
export const TABLE_MANAGEMENT_HEADER_ROW = 9;

/**
 * Builds a "Gestão de Mesas" report sheet: a summary (tables, capacity,
 * seated/free seats, unassigned guests) followed by one row per table with
 * its occupancy and seated guest names, plus a trailing row for guests with
 * no table. Used alongside `buildGuestExportRows`/the blank template so both
 * downloaded workbooks carry a table-management dashboard tab.
 */
export function buildTableManagementRows(guests: ExportableGuest[], tables: ExportableTable[]): (string | number)[][] {
  const guestsByTable = new Map<string, ExportableGuest[]>();
  const unassigned: ExportableGuest[] = [];
  guests.forEach((g) => {
    if (g.tableId) {
      const list = guestsByTable.get(g.tableId) ?? [];
      list.push(g);
      guestsByTable.set(g.tableId, list);
    } else {
      unassigned.push(g);
    }
  });

  const guestLabel = (g: ExportableGuest) => (g.count > 1 ? `${g.name} (x${g.count})` : g.name);
  const seatedCount = (tableGuests: ExportableGuest[]) => tableGuests.reduce((a, g) => a + g.count, 0);

  const totalCapacity = tables.reduce((a, t) => a + (t.capacity ?? 0), 0);
  const totalSeated = guests.reduce((a, g) => a + (g.tableId ? g.count : 0), 0);
  const unassignedCount = seatedCount(unassigned);

  const rows: (string | number)[][] = [
    ["Gestão de Mesas — Resumo"],
    [],
    ["Total de Mesas", tables.length],
    ["Capacidade Total", totalCapacity],
    ["Lugares Ocupados", totalSeated],
    ["Lugares Livres", totalCapacity - totalSeated],
    ["Convidados Sem Mesa", unassignedCount],
    [],
    ["Mesa", "Capacidade", "Ocupados", "Livres", "Ocupação (%)", "Estado", "Convidados"],
  ];

  tables.forEach((t) => {
    const tableGuests = guestsByTable.get(t.id) ?? [];
    const seated = seatedCount(tableGuests);
    const capacity = t.capacity ?? 0;
    const occupancy = capacity > 0 ? Math.round((seated / capacity) * 100) : 0;
    rows.push([
      t.name,
      capacity,
      seated,
      capacity - seated,
      occupancy,
      seated > capacity ? "Excedida" : "OK",
      tableGuests.map(guestLabel).join(", "),
    ]);
  });

  if (unassigned.length > 0) {
    rows.push(["Sem Mesa", "", unassignedCount, "", "", "", unassigned.map(guestLabel).join(", ")]);
  }

  return rows;
}
