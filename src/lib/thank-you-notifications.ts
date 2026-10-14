/**
 * Post-wedding thank-you WhatsApp to guests (see POST /api/cron/thank-you).
 * Everything here is configured per invitation in Settings > Secções:
 * whether it's on, how many days after eventDate it goes out, which guests
 * get it and the message itself.
 */

/** Default message ({{nome}}/{{casal}}/{{link}} placeholders, same as the Messages tab templates). */
export const DEFAULT_THANK_YOU_TEMPLATE =
  "Olá *{{nome}}*! 💛 Obrigado por fazeres parte do nosso grande dia. A tua presença e o teu carinho tornaram tudo ainda mais especial. Revive o convite e deixa-nos uma mensagem aqui: {{link}}\n\n— {{casal}}";

/** Every placeholder the thank-you template supports, for the Settings UI. */
export const THANK_YOU_MESSAGE_PLACEHOLDERS = [
  { token: "{{nome}}", label: "Nome do convidado" },
  { token: "{{casal}}", label: "Nomes do casal" },
  { token: "{{link}}", label: "Link do convite do convidado" },
  { token: "{{acompanhantes}}", label: "Quem vem com o convidado («com Rui e Sara»)" },
] as const;

export const THANK_YOU_DEFAULT_DAYS_AFTER = 1;
export const THANK_YOU_MAX_DAYS_AFTER = 30;

/**
 * How many days past the scheduled day the cron still sends. Covers a
 * scheduler that was down on the day, or the owner turning the feature on a
 * little late, without ever surprising guests weeks afterwards. Guests are
 * marked (Guest.thankYouNotifiedAt), so the window never causes a resend.
 */
export const THANK_YOU_GRACE_DAYS = 7;

/**
 * Which guests get the message: CONFIRMED only, RESPONDED (confirmed or
 * declined — declined guests still sent their wishes) or ALL (including
 * guests who never replied).
 */
export const THANK_YOU_AUDIENCES = ["CONFIRMED", "RESPONDED", "ALL"] as const;
export type ThankYouAudience = (typeof THANK_YOU_AUDIENCES)[number];
export const THANK_YOU_DEFAULT_AUDIENCE: ThankYouAudience = "CONFIRMED";

export const THANK_YOU_AUDIENCE_LABELS: Record<ThankYouAudience, { label: string; desc: string }> = {
  CONFIRMED: { label: "Confirmados", desc: "Só quem confirmou presença" },
  RESPONDED: { label: "Responderam", desc: "Confirmados e quem não pôde vir" },
  ALL: { label: "Todos", desc: "Todos os convidados com telefone" },
};

export function isThankYouAudience(value: unknown): value is ThankYouAudience {
  return typeof value === "string" && (THANK_YOU_AUDIENCES as readonly string[]).includes(value);
}

export function isValidThankYouDaysAfter(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= THANK_YOU_MAX_DAYS_AFTER;
}

/** Guest statuses the audience covers, for the cron's Prisma filter. */
export function statusesForAudience(audience: string | null | undefined): string[] {
  switch (isThankYouAudience(audience) ? audience : THANK_YOU_DEFAULT_AUDIENCE) {
    case "ALL":
      return ["CONFIRMED", "DECLINED", "PENDING"];
    case "RESPONDED":
      return ["CONFIRMED", "DECLINED"];
    default:
      return ["CONFIRMED"];
  }
}

/** UTC calendar day the thank-you goes out on: eventDate + daysAfter. */
export function computeThankYouTriggerDate(eventDate: Date, daysAfter: number | null | undefined): Date {
  const days = isValidThankYouDaysAfter(daysAfter) ? daysAfter : THANK_YOU_DEFAULT_DAYS_AFTER;
  return new Date(Date.UTC(eventDate.getUTCFullYear(), eventDate.getUTCMonth(), eventDate.getUTCDate() + days));
}

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** True from the trigger day through THANK_YOU_GRACE_DAYS after it. */
export function isWithinThankYouWindow(triggerDate: Date, now: Date): boolean {
  const today = startOfUtcDay(now);
  const start = startOfUtcDay(triggerDate);
  return today >= start && today <= start + THANK_YOU_GRACE_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Start of the UTC day after the wedding: a message the owner sends a guest
 * from then on is taken as their own thank-you, so the automatic one skips
 * that guest. Messages on the day itself ("see you at 15h") don't count.
 */
export function manualThankYouCutoff(eventDate: Date): Date {
  return new Date(Date.UTC(eventDate.getUTCFullYear(), eventDate.getUTCMonth(), eventDate.getUTCDate() + 1));
}

/** Where the thank-you stands for an invitation, for the Settings card. `date` is the UTC day it sends on. */
export type ThankYouState =
  | { kind: "off" }
  | { kind: "no-date" }
  | { kind: "scheduled"; date: Date }
  | { kind: "sending"; date: Date }
  | { kind: "past"; date: Date };

export function getThankYouState(
  inv: { thankYouEnabled?: boolean | null; thankYouDaysAfter?: number | null; eventDate?: string | Date | null },
  now: Date = new Date()
): ThankYouState {
  if (!inv.thankYouEnabled) return { kind: "off" };
  if (!inv.eventDate) return { kind: "no-date" };
  const eventDate = new Date(inv.eventDate);
  if (Number.isNaN(eventDate.getTime())) return { kind: "no-date" };

  const date = computeThankYouTriggerDate(eventDate, inv.thankYouDaysAfter);
  if (startOfUtcDay(now) < date.getTime()) return { kind: "scheduled", date };
  if (isWithinThankYouWindow(date, now)) return { kind: "sending", date };
  return { kind: "past", date };
}
