import { validateMZPhoneClient } from "@/lib/guests/phoneValidation";

export interface ParsedGuestRow {
  name: string;
  phone: string;
  count: number;
  tableName: string;
  message: string;
}

export interface ParseGuestRowsResult {
  guests: ParsedGuestRow[];
  errors: string[];
  warnings: string[];
}

export function parseGuestRows(
  rows: unknown[][],
  currentTotal: number,
  guestLimit: number,
  tierName: string
): ParseGuestRowsResult {
  const firstCell = rows[0] && rows[0][0] ? String(rows[0][0]).toLowerCase() : "";
  const startIndex = firstCell.includes("nome") ? 1 : 0;

  const parsedGuests: ParsedGuestRow[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  let importTotalCount = 0;

  for (let i = startIndex; i < rows.length; i++) {
    const row = (rows[i] as unknown[]) || [];
    if (row.length === 0) continue;

    const name = row[0] ? String(row[0]).trim() : "";
    const phone = row[1] ? String(row[1]).trim() : "";
    const countStr = row[2] ? String(row[2]).trim() : "";
    const tableName = row[3] ? String(row[3]).trim() : "";
    const message = row[4] ? String(row[4]).trim() : "";

    // Skip completely empty lines
    if (!name && !phone && !countStr && !tableName && !message) {
      continue;
    }

    const lineNum = i + 1;

    if (!name) {
      errors.push(`Linha ${lineNum}: O nome do convidado é obrigatório.`);
      continue;
    }

    if (name.length < 2 || name.length > 100) {
      errors.push(`Linha ${lineNum} (${name}): O nome deve ter entre 2 e 100 caracteres.`);
    }

    const count = parseInt(countStr) || 1;
    if (isNaN(count) || count < 1 || count > 30) {
      errors.push(
        `Linha ${lineNum} (${name}): A quantidade de pessoas "${countStr}" é inválida (deve ser entre 1 e 30).`
      );
    } else {
      importTotalCount += count;
    }

    if (phone) {
      const phoneErr = validateMZPhoneClient(phone);
      if (phoneErr) {
        errors.push(`Linha ${lineNum} (${name}): ${phoneErr}`);
      }
    }

    parsedGuests.push({ name, phone, count, tableName, message });
  }

  // Limit validation warnings
  if (currentTotal + importTotalCount > guestLimit) {
    errors.push(
      `Limite do Plano Excedido: O seu plano ${tierName} tem um limite de ${guestLimit} convidados. Tem atualmente ${currentTotal} adicionados. Esta lista adiciona mais ${importTotalCount} convidados, o que excederia o limite.`
    );
  }

  return { guests: parsedGuests, errors, warnings };
}
