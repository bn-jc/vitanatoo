/**
 * Price plans on the shared app (INSTANCE_MODE=platform): what one looks
 * like, how its price reads, and how /admin's form is checked. No database
 * here, so the landing page and client components can use it; the checks on
 * what an account may do are in src/lib/plan-limits.ts.
 */
import type { InvitationType } from "@/lib/invitation-types";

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

/** What a plan allows, in one line, for /admin and the owner's dashboard. */
export function planLimitsLine(plan: Pick<PlanInfo, "guestLimit" | "invitationLimit" | "eventType">): string {
  const parts = [
    plan.eventType === "wedding" ? "Só casamentos" : plan.eventType === "birthday" ? "Só aniversários" : "Qualquer evento",
    plan.guestLimit === null ? "convidados sem limite" : `até ${formatMeticais(plan.guestLimit)} pessoas por convite`,
    plan.invitationLimit === null ? "convites sem limite" : plan.invitationLimit === 1 ? "1 convite" : `${plan.invitationLimit} convites`,
  ];
  return parts.join(" · ");
}

/** Whether a plan can be paid online: on show, with one price (a range or "a partir de" is agreed with us first). */
export function isPayableOnline(plan: Pick<PlanInfo, "price" | "priceMax" | "priceFrom" | "isPublic">): boolean {
  return plan.isPublic && plan.price > 0 && plan.priceMax === null && !plan.priceFrom;
}

/**
 * Why a plan wouldn't serve the invitations an account has already built, or
 * null: said before they pay for it. Invitations of a type the plan doesn't
 * cover are left out while there's one it does.
 */
export function planMisfit(
  plan: Pick<PlanInfo, "eventType" | "invitationLimit" | "guestLimit">,
  invitations: { type: InvitationType; people: number }[],
): string | null {
  const covered = invitations.filter((i) => !plan.eventType || i.type === plan.eventType);
  if (invitations.length > 0 && covered.length === 0) {
    return plan.eventType === "birthday" ? "Só para aniversários, e o seu convite é de casamento." : "Só para casamentos, e o seu convite é de aniversário.";
  }
  if (plan.invitationLimit !== null && covered.length > plan.invitationLimit) {
    return `Permite ${plan.invitationLimit === 1 ? "1 convite" : `${plan.invitationLimit} convites`}, e já tem ${covered.length}. Apague os que não vai usar ou escolha outro plano.`;
  }
  const people = Math.max(0, ...covered.map((i) => i.people));
  if (plan.guestLimit !== null && people > plan.guestLimit) {
    return `Até ${formatMeticais(plan.guestLimit)} pessoas por convite, e a sua lista já tem ${formatMeticais(people)}.`;
  }
  return null;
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

  let price = base?.price ?? 0;
  if (has("price") || !base) {
    const p = optionalWhole(body.price, PLAN_PRICE_MAX);
    if (p === undefined || p === null) return { error: "Indique o preço em meticais (um número inteiro)." };
    price = p;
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

  const priceFrom = has("priceFrom") ? body.priceFrom === true : (base?.priceFrom ?? false);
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
    name: "Aniversário", audience: "Até 60 convidados", price: 1500, priceMax: 2500, priceFrom: false,
    guestLimit: 60, invitationLimit: 1, eventType: "birthday", highlighted: false, isPublic: true, position: 0,
    features: ["Convite com o modelo Festa ou Noite de Festa", "Confirmações por WhatsApp", "Lista de convidados e mesas"].join("\n"),
  },
  {
    name: "Casamento Essencial", audience: "Até 120 convidados, o casal configura", price: 4000, priceMax: null, priceFrom: false,
    guestLimit: 120, invitationLimit: 1, eventType: "wedding", highlighted: false, isPublic: true, position: 1,
    features: ["Convite personalizado por convidado", "Confirmações e lembretes automáticos", "Mesas, mural e lista de presentes"].join("\n"),
  },
  {
    name: "Casamento Completo", audience: "Até 300 convidados", price: 7500, priceMax: null, priceFrom: false,
    guestLimit: 300, invitationLimit: 2, eventType: "wedding", highlighted: true, isPublic: true, position: 2,
    features: ["Tudo do Essencial", "Mais convites (ex.: sábado e domingo)", "Agradecimento depois da festa"].join("\n"),
  },
  {
    name: "Casamento Premium", audience: "Sem limite, nós configuramos", price: 12000, priceMax: null, priceFrom: true,
    guestLimit: null, invitationLimit: null, eventType: "wedding", highlighted: false, isPublic: true, position: 3,
    features: ["Nós importamos a lista e escolhemos o modelo", "Cartões para imprimir (PNG e PDF)", "Apoio direto até ao dia"].join("\n"),
  },
];

/**
 * Why a plan can't take an invitation from another account, or null: the same
 * check on the server (src/lib/move-invitation.ts) and in /admin, which says
 * it as soon as the customer is picked. `owned` is how many they have already.
 */
export function moveToPlanProblem(
  plan: Pick<PlanInfo, "name" | "invitationLimit" | "guestLimit"> & { eventType: string | null },
  invitation: { type: InvitationType; people: number },
  owned: number,
): string | null {
  if (plan.eventType && plan.eventType !== invitation.type) {
    return `O plano deste cliente (${plan.name}) é só para ${plan.eventType === "birthday" ? "aniversários" : "casamentos"}. Mude-lhe o plano primeiro.`;
  }
  if (plan.invitationLimit !== null && owned >= plan.invitationLimit) {
    return `O plano deste cliente (${plan.name}) não permite mais convites. Mude-lhe o plano primeiro.`;
  }
  if (plan.guestLimit !== null && invitation.people > plan.guestLimit) {
    return `O convite tem mais pessoas do que o plano deste cliente (${plan.name}) permite. Mude-lhe o plano primeiro.`;
  }
  return null;
}
