import { formatCoupleNames } from "@/lib/guests/messageTemplates";
import { formatDateBeautifully } from "@/lib/date-utils";

/**
 * Default reminder written in the groom-to-bride voice the feature was asked
 * for ("send it like it's me to my wife") — the owner is free to rewrite it
 * in Settings if the roles should run the other way. {{dias}} resolves to a
 * full contextual phrase (see daysPhrase below), not a bare number, so it
 * reads naturally on both ordinary days and the day of the wedding itself.
 */
export const DEFAULT_COUNTDOWN_TEMPLATE =
  "Meu amor 💍 {{dias}} — {{data}}. Cada dia que passa faz-me querer ainda mais o momento em que te poderei chamar, para sempre, de minha esposa. Amo-te. ❤️";

/** Every placeholder DEFAULT_COUNTDOWN_TEMPLATE supports, for the Settings UI. */
export const COUNTDOWN_MESSAGE_PLACEHOLDERS = [
  { token: "{{dias}}", label: "Frase da contagem", example: "faltam apenas 12 dias para o nosso grande dia" },
  { token: "{{data}}", label: "Data do evento", example: "Sexta-feira, 25 de Dezembro de 2026" },
  { token: "{{casal}}", label: "Nomes do casal", example: "Bruno & Ana" },
] as const;

/** Calendar-day difference between `eventDate` and `now`, both compared at UTC midnight — never negative-by-timezone-jitter for "today". */
export function computeDaysRemaining(eventDate: Date, now: Date): number {
  const startOfEventDay = Date.UTC(eventDate.getUTCFullYear(), eventDate.getUTCMonth(), eventDate.getUTCDate());
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((startOfEventDay - startOfToday) / (1000 * 60 * 60 * 24));
}

/** "faltam apenas 12 dias para o nosso grande dia" / singular / day-of variant. */
function daysPhrase(daysRemaining: number): string {
  if (daysRemaining <= 0) return "é hoje o nosso grande dia";
  if (daysRemaining === 1) return "falta apenas 1 dia para o nosso grande dia";
  return `faltam apenas ${daysRemaining} dias para o nosso grande dia`;
}

export interface CountdownMessageInput {
  brideName: string;
  groomName: string;
  /** Invitation.nameOrder — who's named first. */
  nameOrder?: string | null;
  eventDate: Date;
  daysRemaining: number;
  template?: string | null;
}

/** Renders the daily "days left" WhatsApp sent to the couple (see POST /api/cron/countdown). */
export function buildCountdownMessage({ brideName, groomName, nameOrder, eventDate, daysRemaining, template }: CountdownMessageInput): string {
  const rendered = (template?.trim() || DEFAULT_COUNTDOWN_TEMPLATE)
    .replace(/\{\{dias\}\}/g, daysPhrase(daysRemaining))
    .replace(/\{\{data\}\}/g, formatDateBeautifully(eventDate.toISOString()))
    .replace(/\{\{casal\}\}/g, formatCoupleNames(groomName, brideName, nameOrder));
  return rendered;
}
