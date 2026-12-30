/**
 * Price plans on the shared app (INSTANCE_MODE=platform): what one looks
 * like, how its price reads, and how /admin's form is checked. No database
 * here, so the landing page and client components can use it; the checks on
 * what an account may do are in src/lib/plan-limits.ts.
 */
import type { InvitationType } from "@/lib/invitation-types";
import type { InstanceMode } from "@/lib/instance-mode";

export const PLAN_EVENT_TYPES = ["wedding", "birthday"] as const satisfies readonly InvitationType[];
export type PlanEventType = (typeof PLAN_EVENT_TYPES)[number];

export const PLAN_NAME_MAX_LENGTH = 60;
export const PLAN_AUDIENCE_MAX_LENGTH = 120;
export const PLAN_FEATURES_MAX = 8;
export const PLAN_FEATURE_MAX_LENGTH = 120;
/** No plan is worth more than this (MZN): catches a typo'd extra zero or two. */
export const PLAN_PRICE_MAX = 10_000_000;
export const PLAN_GUEST_LIMIT_MAX = 100_000;
export const PLAN_INVITATION_LIMIT_MAX = 100;

/** A plan as the API sends it: features as a list. */
export interface PlanInfo {
  id: string;
  name: string;
  audience: string;
  features: string[];
  price: number;
  priceMax: number | null;
  priceFrom: boolean;
  guestLimit: number | null;
  invitationLimit: number | null;
  eventType: PlanEventType | null;
  highlighted: boolean;
  isPublic: boolean;
  position: number;
}

/** The fields /admin edits, as stored (features one per line). */
export interface PlanFields {
  name: string;
  audience: string;
  features: string;
  price: number;
  priceMax: number | null;
  priceFrom: boolean;
  guestLimit: number | null;
  invitationLimit: number | null;
  eventType: PlanEventType | null;
  highlighted: boolean;
  isPublic: boolean;
  position: number;
}

export function isPlanEventType(value: unknown): value is PlanEventType {
  return typeof value === "string" && (PLAN_EVENT_TYPES as readonly string[]).includes(value);
}

/** A stored plan row as the API sends it. */
export function toPlanInfo(row: Omit<PlanFields, "eventType"> & { id: string; eventType: string | null }): PlanInfo {
  return {
    id: row.id,
    name: row.name,
    audience: row.audience,
    features: splitFeatures(row.features),
    price: row.price,
    priceMax: row.priceMax,
    priceFrom: row.priceFrom,
    guestLimit: row.guestLimit,
    invitationLimit: row.invitationLimit,
    eventType: isPlanEventType(row.eventType) ? row.eventType : null,
    highlighted: row.highlighted,
    isPublic: row.isPublic,
    position: row.position,
  };
}

export function splitFeatures(features: string): string[] {
  return features.split("\n").map((f) => f.trim()).filter(Boolean);
}

/** 12000 → "12 000", with a no-break space so a price never wraps inside. */
export function formatMeticais(amount: number): string {
  return String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}

/** "4 000", "1 500 – 2 500" or "12 000+" (the currency goes beside it). */
export function formatPlanPrice(plan: Pick<PlanInfo, "price" | "priceMax" | "priceFrom">): string {
  if (plan.priceMax !== null && plan.priceMax > plan.price) {
    return `${formatMeticais(plan.price)} – ${formatMeticais(plan.priceMax)}`;
  }
  return `${formatMeticais(plan.price)}${plan.priceFrom ? "+" : ""}`;
}

/** A plan with no price at all: "a partir de" with none given (stored as 0). They ask us for a quote. */
export function isByQuote(plan: Pick<PlanInfo, "price" | "priceFrom">): boolean {
  return plan.priceFrom && plan.price === 0;
}

/** The price with its currency, "4 000 MZN", or "Sob orçamento". */
export function planPriceLabel(plan: Pick<PlanInfo, "price" | "priceMax" | "priceFrom">): string {
  return isByQuote(plan) ? "Sob orçamento" : `${formatPlanPrice(plan)} MZN`;
}

/** What a plan allows, in one line, for /admin and the owner's dashboard. */
export function planLimitsLine(plan: Pick<PlanInfo, "guestLimit" | "invitationLimit" | "eventType">): string {
  const parts = [
    plan.eventType === "wedding" ? "Só casamentos" : plan.eventType === "birthday" ? "Só aniversários" : "Qualquer evento",
    plan.guestLimit === null ? "convidados sem limite" : `até ${formatMeticais(plan.guestLimit)} pessoas por convite`,
    plan.invitationLimit === null ? "convites sem limite" : plan.invitationLimit === 1 ? "1 convite" : `${plan.invitationLimit} convites`,
  ];
  return parts.join(" · ");
}

type Parsed = { data: PlanFields; error?: undefined } | { data?: undefined; error: string };

function optionalWhole(value: unknown, max: number): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(String(value).replace(/\s/g, ""));
  if (!Number.isInteger(n) || n < 1 || n > max) return undefined;
  return n;
}

/**
 * Checks /admin's plan form (POST/PUT /api/admin/plans). Every field is
 * required on a new plan; on an update, `base` (the stored plan) fills in
 * whatever the body leaves out.
 */
export function parsePlanInput(body: Record<string, unknown>, base?: PlanFields): Parsed {
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");

  const name = has("name") || !base ? text("name") : base.name;
  if (name.length < 2 || name.length > PLAN_NAME_MAX_LENGTH) {
    return { error: `O nome do plano deve ter entre 2 e ${PLAN_NAME_MAX_LENGTH} caracteres.` };
  }

  const audience = has("audience") || !base ? text("audience") : base.audience;
  if (audience.length > PLAN_AUDIENCE_MAX_LENGTH) {
    return { error: `"Para quem" pode ter até ${PLAN_AUDIENCE_MAX_LENGTH} caracteres.` };
  }

  let features = base?.features ?? "";
  if (has("features") || !base) {
    const raw = body.features;
    const list = Array.isArray(raw) ? raw.map((f) => String(f)) : typeof raw === "string" ? raw.split("\n") : [];
    const items = list.map((f) => f.trim()).filter(Boolean);
    if (items.length > PLAN_FEATURES_MAX) return { error: `No máximo ${PLAN_FEATURES_MAX} itens no que o plano inclui.` };
    if (items.some((f) => f.length > PLAN_FEATURE_MAX_LENGTH)) {
      return { error: `Cada item do que o plano inclui pode ter até ${PLAN_FEATURE_MAX_LENGTH} caracteres.` };
    }
    features = items.join("\n");
  }

  const priceFrom = has("priceFrom") ? body.priceFrom === true : (base?.priceFrom ?? false);
  let price = base?.price ?? 0;
  if (has("price") || !base) {
    const none = body.price === null || body.price === undefined || body.price === "" || Number(body.price) === 0;
    // No price is only for a plan by quote (isByQuote()).
    const p = priceFrom && none ? 0 : optionalWhole(body.price, PLAN_PRICE_MAX);
    if (p === undefined || p === null) return { error: "Indique o preço em meticais (um número inteiro)." };
    price = p;
  } else if (price === 0 && base?.priceFrom && !priceFrom) {
    return { error: "Indique o preço em meticais (um número inteiro)." };
  }

  let priceMax = base?.priceMax ?? null;
  if (has("priceMax")) {
    const p = optionalWhole(body.priceMax, PLAN_PRICE_MAX);
    if (p === undefined) return { error: "O preço máximo deve ser um número inteiro de meticais." };
    priceMax = p;
  }
  if (priceMax !== null && priceMax <= price) {
    return { error: "O preço máximo deve ser maior do que o preço." };
  }

  if (priceFrom && priceMax !== null) {
    return { error: "Escolha um intervalo de preços ou \"a partir de\", não os dois." };
  }

  let guestLimit = base?.guestLimit ?? null;
  if (has("guestLimit")) {
    const g = optionalWhole(body.guestLimit, PLAN_GUEST_LIMIT_MAX);
    if (g === undefined) return { error: "O limite de convidados deve ser um número inteiro (ou vazio, sem limite)." };
    guestLimit = g;
  }

  let invitationLimit = base?.invitationLimit ?? null;
  if (has("invitationLimit")) {
    const i = optionalWhole(body.invitationLimit, PLAN_INVITATION_LIMIT_MAX);
    if (i === undefined) return { error: "O limite de convites deve ser um número inteiro (ou vazio, sem limite)." };
    invitationLimit = i;
  }

  let eventType = base?.eventType ?? null;
  if (has("eventType")) {
    if (body.eventType === null || body.eventType === "") eventType = null;
    else if (isPlanEventType(body.eventType)) eventType = body.eventType;
    else return { error: "Tipo de evento inválido." };
  }

  let position = base?.position ?? 0;
  if (has("position")) {
    const n = Number(body.position);
    if (!Number.isInteger(n) || n < 0 || n > 1000) return { error: "Posição inválida." };
    position = n;
  }

  const highlighted = has("highlighted") ? body.highlighted === true : (base?.highlighted ?? false);
  const isPublic = has("isPublic") ? body.isPublic === true : (base?.isPublic ?? true);

  return { data: { name, audience, features, price, priceMax, priceFrom, guestLimit, invitationLimit, eventType, highlighted, isPublic, position } };
}

/** The plans a new shared app starts with (the first price list), for /admin to change. */
export const DEFAULT_PLANS: PlanFields[] = [
  {
    name: "Aniversário", audience: "Até 60 convidados", price: 1500, priceMax: null, priceFrom: false,
    guestLimit: 60, invitationLimit: 1, eventType: "birthday", highlighted: false, isPublic: true, position: 0,
    features: ["Convite com o modelo Festa ou Noite de Festa", "Confirmações por WhatsApp", "Lista de convidados e mesas"].join("\n"),
  },
  {
    name: "Aniversário Grande", audience: "Até 150 convidados", price: 2500, priceMax: null, priceFrom: false,
    guestLimit: 150, invitationLimit: 1, eventType: "birthday", highlighted: false, isPublic: true, position: 1,
    features: ["Convite com o modelo Festa ou Noite de Festa", "Confirmações por WhatsApp", "Lista de convidados e mesas"].join("\n"),
  },
  {
    name: "Casamento Essencial", audience: "Até 120 convidados, o casal configura", price: 4000, priceMax: null, priceFrom: false,
    guestLimit: 120, invitationLimit: 1, eventType: "wedding", highlighted: false, isPublic: true, position: 2,
    features: ["Convite personalizado por convidado", "Confirmações e lembretes automáticos", "Mesas, mural e lista de presentes"].join("\n"),
  },
  {
    name: "Casamento Completo", audience: "Até 300 convidados", price: 7500, priceMax: null, priceFrom: false,
    guestLimit: 300, invitationLimit: 2, eventType: "wedding", highlighted: true, isPublic: true, position: 3,
    features: ["Tudo do Essencial", "Mais convites (ex.: sábado e domingo)", "Agradecimento depois da festa"].join("\n"),
  },
  {
    name: "Casamento Premium", audience: "Sem limite, nós configuramos", price: 12000, priceMax: null, priceFrom: true,
    guestLimit: null, invitationLimit: null, eventType: "wedding", highlighted: false, isPublic: true, position: 4,
    features: ["Nós importamos a lista e escolhemos o modelo", "Cartões para imprimir (PNG e PDF)", "Apoio direto até ao dia"].join("\n"),
  },
];

/** Every paid plan has it. */
export const SUPPORT_FEATURE = "Apoio garantido pelo WhatsApp, se precisarem";

/**
 * The plans each event can have, one price list for weddings and birthdays.
 * Added once to a shared app, hidden, and then shown on the landing page in
 * place of the older ones (src/lib/db.ts).
 */
export const EVENT_PLANS: PlanFields[] = [
  {
    name: "Pequeno", audience: "Até 50 pessoas", price: 1000, priceMax: null, priceFrom: false,
    guestLimit: 50, invitationLimit: 1, eventType: null, highlighted: false, isPublic: false, position: 11,
    features: ["Envio automático pelo WhatsApp", "Lembretes e agradecimentos", "Mesas e PDF de recordação", SUPPORT_FEATURE].join("\n"),
  },
  {
    name: "Essencial", audience: "Até 150 pessoas", price: 2500, priceMax: null, priceFrom: false,
    guestLimit: 150, invitationLimit: 1, eventType: null, highlighted: true, isPublic: false, position: 12,
    features: ["Envio automático pelo WhatsApp", "Lembretes e agradecimentos", "Mesas e PDF de recordação", SUPPORT_FEATURE].join("\n"),
  },
  {
    name: "Completo", audience: "Até 300 pessoas", price: 5000, priceMax: null, priceFrom: false,
    guestLimit: 300, invitationLimit: 1, eventType: null, highlighted: false, isPublic: false, position: 13,
    features: ["Envio automático pelo WhatsApp", "Lembretes e agradecimentos", "Mesas e PDF de recordação", SUPPORT_FEATURE].join("\n"),
  },
];

/**
 * A design and features made for one couple, with no price: they ask us for a
 * quote. Added once to a shared app, shown on the landing page (src/lib/db.ts).
 */
export const CUSTOM_PLAN: PlanFields = {
  name: "Personalizado", audience: "Até 300 pessoas", price: 0, priceMax: null, priceFrom: true,
  guestLimit: 300, invitationLimit: 1, eventType: null, highlighted: false, isPublic: true, position: 14,
  features: ["Um modelo desenhado de raiz para vocês", "Funcionalidades novas, a combinar connosco", "Tudo o que os outros planos pagos incluem"].join("\n"),
};

/** A plan's features with the support line added, or null when it has it already or has no room. */
export function withSupport(features: string): string | null {
  const items = splitFeatures(features);
  if (items.includes(SUPPORT_FEATURE) || items.length >= PLAN_FEATURES_MAX) return null;
  return [...items, SUPPORT_FEATURE].join("\n");
}

/**
 * What going past a plan costs, by one rule for every plan: half its people
 * more, or another day of the event, each for half its price. Null for a plan
 * with no people limit or no fixed price. We add both by hand in /admin.
 */
export function planExtras(plan: Pick<PlanInfo, "price" | "priceMax" | "priceFrom" | "guestLimit">): { people: number; price: number } | null {
  if (!plan.guestLimit || plan.guestLimit < 2 || plan.price < 2 || plan.priceMax !== null || plan.priceFrom) return null;
  return { people: Math.round(plan.guestLimit / 2), price: Math.round(plan.price / 2) };
}

/** An event without a paid plan is on the free one: up to this many people. */
export const FREE_GUEST_LIMIT = 50;

type PlannedEvent = { planId?: string | null; oldTerms?: boolean | null };

/**
 * Whether an event is on the free plan (plans exist only on the shared app):
 * the couple sends the invitations from their own WhatsApp, and Vitana sends
 * nothing, automatic replies included.
 */
export function isFreeEvent(mode: InstanceMode, event: PlannedEvent): boolean {
  return mode === "platform" && !event.planId;
}

/** Whether an event has the seating tables and the keepsake PDF: paid plans, and invitations from before the free one. */
export function hasPaidTools(mode: InstanceMode, event: PlannedEvent): boolean {
  return !isFreeEvent(mode, event) || !!event.oldTerms;
}

/** People an event may have: its plan's, plus the extra ones paid for; null = no limit. */
export function eventGuestLimit(plan: Pick<PlanInfo, "guestLimit">, extraGuests: number): number | null {
  return plan.guestLimit === null ? null : plan.guestLimit + extraGuests;
}

/**
 * Whether an account's own plan (User.planId, from before events had theirs)
 * covers one more invitation. `covered` is how many already have a plan.
 */
export function accountPlanCovers(
  plan: Pick<PlanInfo, "invitationLimit" | "guestLimit"> & { eventType: string | null },
  invitation: { type: InvitationType; people: number },
  covered: number,
): boolean {
  return (!plan.eventType || plan.eventType === invitation.type)
    && (plan.invitationLimit === null || covered < plan.invitationLimit)
    && (plan.guestLimit === null || invitation.people <= plan.guestLimit);
}

/**
 * Whether an invitation's plan goes with it to another account: one that was
 * paid for does (one by quote too), a free one ("Fundador") belongs to the account it was given to.
 */
export function planMovesAlong(plan: Pick<PlanInfo, "price" | "priceFrom"> | null | undefined): boolean {
  return !!plan && (plan.price > 0 || isByQuote(plan));
}

/** The most extra people /admin can add to an event's plan. */
export const MAX_EXTRA_GUESTS = 5000;

/** Why a plan can't be this kind of event's, or null. */
export function planEventProblem(plan: { name: string; eventType: string | null }, type: InvitationType): string | null {
  if (!plan.eventType || plan.eventType === type) return null;
  return `O plano ${plan.name} é só para ${plan.eventType === "birthday" ? "aniversários" : "casamentos"}.`;
}

/** Why an event with this many people can't have a plan for `limit`, or null. */
export function peopleOverPlan(limit: number | null, people: number): string | null {
  if (limit === null || people <= limit) return null;
  return `Este convite já tem ${formatMeticais(people)} pessoas e ficaria com um limite de ${formatMeticais(limit)}. Acrescente pessoas ou escolha um plano maior.`;
}

type EventIdentity = { id: string; type?: string | null; brideName?: string | null; groomName?: string | null; honoreeName?: string | null; extraDateOfId?: string | null };
const plainName = (name: string | null | undefined) => (name ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Why an invitation can't be an extra date of `main`, or null. One plan is one
 * event, so both must be for the same couple (or the same birthday person);
 * an organiser's next wedding needs a plan of its own.
 */
export function extraDateProblem(main: EventIdentity, inv: EventIdentity, hasExtraDates: boolean): string | null {
  if (main.id === inv.id) return "Um convite não pode ser outra data de si próprio.";
  if (main.extraDateOfId) return "Escolha o convite principal, não outra das suas datas.";
  if (hasExtraDates) return "Este convite já tem outras datas, por isso é o principal.";
  const names = (i: EventIdentity) => (i.type === "birthday" ? [i.honoreeName] : [i.brideName, i.groomName]).map(plainName).sort().join("|");
  const same = (main.type === "birthday") === (inv.type === "birthday") && names(main) === names(inv) && /[^|]/.test(names(main));
  return same ? null : "Os dois convites têm de ser do mesmo evento, com os mesmos nomes. Se for o mesmo, corrija os nomes primeiro.";
}
