import { validateGuestPhone } from "@/lib/phone";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";
import { parseCompanionNames, COMPANION_NAME_MAX_LENGTH } from "@/lib/companion-names";

export interface ParsedGuestRow {
  id?: string;
  name: string;
  phone: string;
  /** "Telefone 2": left out when the file has no such column (no change). */
  secondPhone?: string;
  count: number;
  tableName: string;
  status?: string;
  message: string;
  /** "Vêm": how many of `count` are coming. null = the cell was blank
   * (everyone); left out when the file has no such column (no change). */
  attendingCount?: number | null;
  /** "Acompanhantes": the names of the others coming. [] = the cell was
   * blank; left out when the file has no such column (no change). */
  companionNames?: string[];
  /** Only set when the file has a "Grupo" column: blank there means "no
   * group", while a file without the column leaves groups as they are. */
  groupName?: string;
}

export interface ParseGuestRowsResult {
  guests: ParsedGuestRow[];
  errors: string[];
  warnings: string[];
}

/** Column order used by both the blank template and the "export current guests" file. */
export const GUEST_EXPORT_HEADERS = ["ID", "Nome", "Telefone", "Pessoas", "Mesa", "Link", "Status", "Mensagem", "Vêm", "Acompanhantes", "Grupo", "Telefone 2"];

/** A worksheet cell: a plain value, or `{ f }` for a live Excel formula
 * (written without a cached value — `forceFullRecalcOnLoad` makes Excel
 * compute it on open). */
export type SheetCell = string | number | { f: string };

/** Sheet name + column layout shared by every formula that reads the guest
 * list — `Painel` and `Gestão de Mesas` are both built entirely from
 * formulas over this sheet, so it must exist (and use this exact layout,
 * matching `GUEST_EXPORT_HEADERS`) in any workbook that includes them. */
export const CONVIDADOS_SHEET_NAME = "Convidados";
/** Sheet name for `buildTableManagementRows` — also referenced by `Painel`'s
 * cross-sheet formula and by the Instruções text, so it lives here as the
 * single source of truth rather than in each download's caller. */
export const TABLE_MANAGEMENT_SHEET_NAME = "Gestão de Mesas";
/** The export's sheets that never hold the guest list. */
const NON_GUEST_SHEET_NAMES = ["Instruções", "Painel", TABLE_MANAGEMENT_SHEET_NAME];

/**
 * Which sheet of an uploaded workbook to import. Our own export keeps the
 * guests in Convidados, behind Instruções/Painel, so that's read when it's
 * there. A one-sheet file (a CSV, a list made by hand) is just read. Any
 * other workbook gets its first sheet that isn't one of the export's own,
 * plus a warning naming it: e.g. an export whose Convidados was renamed,
 * which would otherwise be read from Instruções without a word.
 */
export function pickGuestSheet(sheetNames: string[]): { sheetName: string | undefined; warning?: string } {
  if (sheetNames.includes(CONVIDADOS_SHEET_NAME)) return { sheetName: CONVIDADOS_SHEET_NAME };
  if (sheetNames.length <= 1) return { sheetName: sheetNames[0] };
  const sheetName = sheetNames.find((name) => !NON_GUEST_SHEET_NAMES.includes(name)) ?? sheetNames[0];
  return {
    sheetName,
    warning: `O ficheiro não tem uma folha chamada "${CONVIDADOS_SHEET_NAME}", por isso foi lida a folha "${sheetName}". Se não for a lista de convidados, dê o nome "${CONVIDADOS_SHEET_NAME}" à folha certa e importe de novo.`,
  };
}
/** A generous fixed range (matching GUEST_EXPORT_HEADERS' row 1 header),
 * so formulas keep working if the user adds more guest rows by hand in
 * Excel later, rather than being tied to today's exact guest count. */
const CONVIDADOS_DATA_FIRST_ROW = 2;
const CONVIDADOS_DATA_LAST_ROW = 501;
const CONVIDADOS_COLUMNS = {
  name: "B",
  count: "D",
  table: "E",
  status: "G",
  /** How many are coming when fewer than "Pessoas"; blank = all of them. */
  attending: "I",
} as const;

/** A `'Convidados'!$COL$2:$COL$501`-style range reference for a Convidados column. */
function convidadosRange(col: string): string {
  return `${CONVIDADOS_SHEET_NAME}!$${col}$${CONVIDADOS_DATA_FIRST_ROW}:$${col}$${CONVIDADOS_DATA_LAST_ROW}`;
}

/**
 * People coming among the Convidados rows matching `criteria` (SUMIFS
 * range/criterion pairs): "Pessoas" where "Vêm" is blank, plus "Vêm" where
 * it isn't, like peopleComing() in the app.
 */
function peopleComingFormula(criteria: string): string {
  const count = convidadosRange(CONVIDADOS_COLUMNS.count);
  const attending = convidadosRange(CONVIDADOS_COLUMNS.attending);
  return `SUMIFS(${count},${criteria},${attending},"")+SUMIFS(${attending},${criteria})`;
}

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
  "telefone 2": "secondPhone",
  "telemovel 2": "secondPhone",
  pessoas: "count",
  mesa: "tableName",
  status: "status",
  mensagem: "message",
  vem: "attendingCount",
  acompanhantes: "companionNames",
  grupo: "groupName",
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
    const secondPhone = cell("secondPhone", -1);
    const countStr = cell("count", 2);
    const tableName = cell("tableName", 3);
    const statusRaw = cell("status", -1);
    const message = cell("message", 4);
    const hasColumn = (field: keyof ParsedGuestRow) => !!columnMap && [...columnMap.values()].includes(field);
    const attendingStr = cell("attendingCount", -1);
    const companionsStr = cell("companionNames", -1);
    const groupName = hasColumn("groupName") ? cell("groupName", -1).replace(/\s+/g, " ") : undefined;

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

    for (const typed of [phone, secondPhone]) {
      if (!typed) continue;
      const phoneResult = validateGuestPhone(typed);
      if (!phoneResult.valid) {
        errors.push(`Linha ${lineNum} (${name}): ${phoneResult.error}`);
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

    // "Vêm": blank = everyone; otherwise 1 to "Pessoas".
    let attendingCount: number | null | undefined;
    if (hasColumn("attendingCount")) {
      if (!attendingStr) attendingCount = null;
      else {
        const n = Number(attendingStr);
        if (!Number.isInteger(n) || n < 1 || n > count) {
          errors.push(`Linha ${lineNum} (${name}): "Vêm" deve ser de 1 a ${count} (ou em branco para todos).`);
        } else {
          attendingCount = n >= count ? null : n;
        }
      }
    }

    // "Acompanhantes": names separated by commas, one per other person coming.
    let companionNames: string[] | undefined;
    if (hasColumn("companionNames")) {
      companionNames = companionsStr.split(/[,;\n]+/).map((n) => n.trim()).filter(Boolean);
      const room = peopleComing({ count, attendingCount }) - 1;
      if (companionNames.length > room) {
        errors.push(`Linha ${lineNum} (${name}): ${companionNames.length} acompanhantes para ${Math.max(room, 0)} ${room === 1 ? "lugar" : "lugares"} (um por cada pessoa além do convidado que vem).`);
      } else if (companionNames.some((n) => n.length > COMPANION_NAME_MAX_LENGTH)) {
        errors.push(`Linha ${lineNum} (${name}): nome de acompanhante com mais de ${COMPANION_NAME_MAX_LENGTH} caracteres.`);
      }
    }

    parsedGuests.push({
      ...(id ? { id } : {}),
      name,
      phone,
      ...(hasColumn("secondPhone") ? { secondPhone } : {}),
      count,
      tableName,
      ...(status ? { status } : {}),
      message,
      ...(attendingCount !== undefined ? { attendingCount } : {}),
      ...(companionNames !== undefined ? { companionNames } : {}),
      ...(groupName !== undefined ? { groupName } : {}),
    });
  }

  return { guests: parsedGuests, errors, warnings };
}

export interface ExportableGuest {
  id: string;
  name: string;
  slug?: string | null;
  phone?: string | null;
  secondPhone?: string | null;
  count: number;
  tableId?: string | null;
  status: string;
  message?: string | null;
  attendingCount?: number | null;
  companionNames?: string | null;
  groupId?: string | null;
}

export interface ExportableTable {
  id: string;
  name: string;
  capacity?: number;
}

export interface ExportableGroup {
  id: string;
  name: string;
}

/**
 * Builds the header + data rows for the "export current guests" Excel
 * download. `baseUrl` is the invite base ("https://vitana.rsvp/{eventSlug}")
 * each guest's slug is appended to for the Link column — pass "" to leave
 * that column blank instead (e.g. no eventSlug available yet).
 */
export function buildGuestExportRows(
  guests: ExportableGuest[],
  tables: ExportableTable[],
  baseUrl = "",
  groups: ExportableGroup[] = []
): (string | number)[][] {
  const tableNameById = new Map(tables.map((t) => [t.id, t.name]));
  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const dataRows = guests.map((g) => [
    g.id,
    g.name,
    g.phone ?? "",
    g.count,
    (g.tableId && tableNameById.get(g.tableId)) || "",
    g.slug && baseUrl ? `${baseUrl}/${g.slug}` : "",
    STATUS_LABELS[g.status] ?? g.status,
    g.message ?? "",
    // Blank when everyone invited is coming.
    isComingWithFewer(g) ? peopleComing(g) : "",
    parseCompanionNames(g.companionNames).join(", "),
    (g.groupId && groupNameById.get(g.groupId)) || "",
    g.secondPhone ?? "",
  ]);
  return [GUEST_EXPORT_HEADERS, ...dataRows];
}

/** 1-based row of the "Mesa | Capacidade | ..." header within the
 * `buildTableManagementRows` sheet — the 5 summary lines above it are always
 * present, so this stays fixed regardless of table count. The table data
 * rows that follow (one per table) are what the occupancy chart plots. */
export const TABLE_MANAGEMENT_HEADER_ROW = 9;

/**
 * Builds the "Gestão de Mesas" sheet: a summary (tables, capacity,
 * seated/free seats, unassigned guests) followed by one row per table with
 * its occupancy. Table name/capacity are static (they're table config, not
 * guest data), but every seated/occupancy/status figure is a live formula
 * reading the `Convidados` sheet — matching a table's guest count by its
 * name in Convidados' "Mesa" column — so the numbers stay correct if guests
 * are added, moved, or reassigned by editing Convidados directly in Excel.
 */
export function buildTableManagementRows(tables: ExportableTable[]): SheetCell[][] {
  const tableStartRow = TABLE_MANAGEMENT_HEADER_ROW + 1;
  const tableEndRow = Math.max(tableStartRow, TABLE_MANAGEMENT_HEADER_ROW + tables.length);
  const tableRange = (col: string) => `$${col}$${tableStartRow}:$${col}$${tableEndRow}`;

  const rows: SheetCell[][] = [
    ["Gestão de Mesas — Resumo"],
    [],
    ["Total de Mesas", { f: `COUNTA(${tableRange("A")})` }],
    ["Capacidade Total", { f: `SUM(${tableRange("B")})` }],
    ["Lugares Ocupados", { f: `SUM(${tableRange("C")})` }],
    ["Lugares Livres", { f: `SUM(${tableRange("D")})` }],
    [
      "Convidados Sem Mesa",
      {
        // People still needing a seat: not who declined, only who's coming.
        f: peopleComingFormula(`${convidadosRange(CONVIDADOS_COLUMNS.table)},"",${convidadosRange(CONVIDADOS_COLUMNS.name)},"<>",${convidadosRange(CONVIDADOS_COLUMNS.status)},"<>Recusado"`),
      },
    ],
    [],
    ["Mesa", "Capacidade", "Ocupados", "Livres", "Ocupação (%)", "Estado"],
  ];

  tables.forEach((t, i) => {
    const row = tableStartRow + i;
    // Like seatsTaken() in the app: not who declined, only who's coming.
    const seated = peopleComingFormula(`${convidadosRange(CONVIDADOS_COLUMNS.table)},$A${row},${convidadosRange(CONVIDADOS_COLUMNS.status)},"<>Recusado"`);
    rows.push([
      t.name,
      t.capacity ?? 0,
      { f: `IF($A${row}="","",${seated})` },
      { f: `IF($A${row}="","",$B${row}-$C${row})` },
      { f: `IF(OR($A${row}="",N($B${row})=0),"",ROUND($C${row}/$B${row}*100,0))` },
      {
        f: `IF($A${row}="","",IF(N($B${row})=0,"Sem capacidade",IF($C${row}>$B${row},"Excedida",IF($C${row}=0,"Vazia",IF($C${row}=$B${row},"Cheia",IF($C${row}/$B${row}<0.6,"Pouco ocupada","Equilibrada"))))))`,
      },
    ]);
  });

  return rows;
}

/**
 * Builds the "Painel" (dashboard) sheet: RSVP counts/rate and headcount
 * KPIs, all live formulas over `Convidados` (plus one reference into
 * `Gestão de Mesas` for the unassigned-guest count, to avoid recomputing
 * the same figure twice). Takes no arguments — it's a fixed formula
 * template, not derived from any JS-side data.
 */
export function buildPainelRows(): SheetCell[][] {
  const nome = convidadosRange(CONVIDADOS_COLUMNS.name);
  const status = convidadosRange(CONVIDADOS_COLUMNS.status);
  const count = convidadosRange(CONVIDADOS_COLUMNS.count);

  return [
    ["Painel — Visão Geral"],
    [],
    ["Respostas (RSVP)"],
    ["Convites", { f: `COUNTIF(${nome},"<>")` }],
    ["Confirmados", { f: `COUNTIF(${status},"Confirmado")` }],
    ["Pendentes", { f: `COUNTIF(${status},"Pendente")` }],
    ["Recusados", { f: `COUNTIF(${status},"Recusado")` }],
    ["Taxa de resposta (%)", { f: "IFERROR(ROUND((B5+B7)/B4*100,0),0)" }],
    [],
    ["Convidados (pessoas)"],
    ["Pessoas convidadas", { f: `SUM(${count})` }],
    ["Pessoas confirmadas", { f: peopleComingFormula(`${status},"Confirmado"`) }],
    ["Média de pessoas por convite", { f: "IFERROR(B11/B4,0)" }],
    [],
    ["Mesas"],
    ["Convidados sem mesa", { f: `'${TABLE_MANAGEMENT_SHEET_NAME}'!$B$7` }],
  ];
}

/** Static how-to-use sheet, always the workbook's first tab. */
export function buildInstrucoesRows(): SheetCell[][] {
  return [
    ["Vitana — Ficheiro de Gestão de Convidados"],
    [],
    ["Este ficheiro tem 4 folhas:"],
    ["• Instruções — esta folha."],
    ["• Painel — resumo das respostas RSVP e das pessoas confirmadas."],
    [`• ${CONVIDADOS_SHEET_NAME} — a lista de convidados. Edite aqui para atualizar os números nas outras folhas.`],
    [`• ${TABLE_MANAGEMENT_SHEET_NAME} — ocupação de cada mesa.`],
    [],
    ["Como funciona"],
    [`As folhas Painel e ${TABLE_MANAGEMENT_SHEET_NAME} usam fórmulas que leem a folha ${CONVIDADOS_SHEET_NAME} — não precisa de editar mais nada.`],
    [`A coluna "Mesa" em ${CONVIDADOS_SHEET_NAME} tem de corresponder exatamente ao nome da mesa em ${TABLE_MANAGEMENT_SHEET_NAME} para a contagem funcionar.`],
    ["Se os números não atualizarem sozinhos ao editar, prima F9 (ou Fórmulas > Calcular Agora) para recalcular."],
    [],
    ["Reimportar para a aplicação"],
    [`Pode reimportar a folha ${CONVIDADOS_SHEET_NAME} deste ficheiro na aplicação para atualizar ou adicionar convidados em massa.`],
    ['A coluna "ID" identifica um convidado existente — deixe em branco para criar um novo.'],
    ['"Vêm": quantas das "Pessoas" vêm, se forem menos (em branco: vêm todas). "Acompanhantes": os nomes de quem vem com o convidado, separados por vírgulas.'],
    ['A coluna "Grupo" põe o convidado num grupo (ex.: Amigos); um grupo que ainda não existe é criado. Em branco: sem grupo.'],
    ['"Telefone 2": outro número para o mesmo convite (ex.: o da esposa). As mensagens de WhatsApp vão para os dois.'],
  ];
}

/** Example rows appended after the real guest list when building the
 * downloadable template — same column order as `GUEST_EXPORT_HEADERS`,
 * showing the expected format for new entries. Blank ID means "create a
 * new guest" on reimport. */
export const GUEST_TEMPLATE_EXAMPLE_ROWS: SheetCell[][] = [
  ["", "João Silva", "841234567", 2, "Mesa 1", "", "Pendente", "Estamos muito felizes por partilhar este momento convosco!", "", "Ana Silva", "Amigos", "861234567"],
  ["", "Maria Oliveira", "", 1, "Mesa 2", "", "Pendente", "", "", "", "", ""],
];
