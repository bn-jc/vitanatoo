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
