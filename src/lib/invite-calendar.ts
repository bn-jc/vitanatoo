/**
 * The month calendar the invite can show instead of the plain date line
 * (Invitation.dateStyle "calendar", see src/components/invite/CalendarDate.tsx).
 * Weeks start on Monday, as calendars do in Mozambique and Portugal. Dates are
 * read in the viewer's local time, like formatDate().
 */

export const WEEKDAY_LABELS = ["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"] as const;

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export interface MonthGrid {
  monthName: string;
  year: number;
  day: number;
  /** One row per week, Monday first; null for the days outside the month. */
  weeks: (number | null)[][];
}

/** The month of `dateStr` laid out week by week, or null for a missing/invalid date. */
export function buildMonthGrid(dateStr: string | null | undefined): MonthGrid | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return null;
  const year = date.getFullYear();
  const month = date.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // getDay(): 0 = Sunday. Shift so Monday is column 0.
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return { monthName: MONTHS[month], year, day: date.getDate(), weeks };
}

/** Whole calendar days from `now` to the wedding day (0 on the day, negative after). */
export function daysUntil(dateStr: string | null | undefined, now: Date = new Date()): number | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return null;
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOf(date) - startOf(now)) / 86_400_000);
}

/** "faltam 367 dias" / "falta 1 dia" / "é hoje!" — nothing once the day has passed. */
export function countdownText(days: number | null, birthday = false): string | null {
  if (days === null || days < 0) return null;
  if (days === 0) return "É hoje!";
  const goal = birthday ? "a celebração" : "o «sim»";
  return days === 1 ? `Falta 1 dia para ${goal}` : `Faltam ${days} dias para ${goal}`;
}
