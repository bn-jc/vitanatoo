/**
 * An offer on the plans' prices for some days ("Dia dos Namorados": Essencial
 * at 750 until 14 February), set in /admin/planos and kept in the database
 * (plan-offer-server.ts). The plans keep their own prices: an offer only
 * changes what's asked for between its two days, so nothing has to be put back.
 */
import { PLAN_PRICE_MAX, formatMeticais, type PlanInfo } from "@/lib/plans";
import { EVENT_TIME_ZONE } from "@/lib/rsvp-deadline";

export interface PlanOffer {
  /** What it's for, as the landing page names it. */
  name: string;
  /** Its first and last day ("2027-02-14"), both included, in Mozambique. */
  from: string;
  until: string;
  /** The offer's price of each plan that has one, by plan id. */
  prices: Record<string, number>;
}

export type OfferState = "coming" | "running" | "over";

export const OFFER_NAME_MAX_LENGTH = 40;
/** Long enough for any holiday, short enough to catch a wrong month or year. */
export const OFFER_MAX_DAYS = 31;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today in Mozambique, as an offer's days are written. */
export function offerToday(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: EVENT_TIME_ZONE });
}

/** "14 de fevereiro" */
export function offerDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("pt-PT", { day: "numeric", month: "long", timeZone: "UTC" });
}

export function offerState(offer: Pick<PlanOffer, "from" | "until">, today: string): OfferState {
  return today < offer.from ? "coming" : today > offer.until ? "over" : "running";
}

/** Only a plan with one fixed price can have another for some days. */
export function canHaveOffer(plan: Pick<PlanInfo, "price" | "priceMax" | "priceFrom">): boolean {
  return plan.priceMax === null && !plan.priceFrom && plan.price > 1;
}

/** What a plan costs in this offer, or null: not in it, or no longer less than its own price. */
export function offerPrice(plan: Pick<PlanInfo, "id" | "price" | "priceMax" | "priceFrom">, offer: PlanOffer): number | null {
  const price = offer.prices[plan.id];
  return price !== undefined && canHaveOffer(plan) && price < plan.price ? price : null;
}

/** The plans as sold today: one in a running offer has its price, and says what it was and until when. */
export function withOffer(plans: PlanInfo[], offer: PlanOffer | null, today: string): PlanInfo[] {
  if (!offer || offerState(offer, today) !== "running") return plans;
  return plans.map((plan) => {
    const price = offerPrice(plan, offer);
    return price === null ? plan : { ...plan, price, offer: { name: offer.name, until: offer.until, regularPrice: plan.price } };
  });
}

function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

type Parsed = { offer: PlanOffer; error?: undefined } | { offer?: undefined; error: string };

/** Checks an offer's shape, typed or stored. A plan with its price left blank isn't in it. */
export function parseOffer(input: unknown): Parsed {
  const given = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const name = typeof given.name === "string" ? given.name.replace(/\s+/g, " ").trim() : "";
  if (name.length < 2 || name.length > OFFER_NAME_MAX_LENGTH) return { error: `Dê um nome à oferta, entre 2 e ${OFFER_NAME_MAX_LENGTH} caracteres.` };
  const { from, until } = given;
  if (!isDay(from) || !isDay(until)) return { error: "Indique o primeiro e o último dia da oferta." };
  if (until < from) return { error: "O último dia não pode ser antes do primeiro." };
  if ((Date.parse(until) - Date.parse(from)) / DAY_MS + 1 > OFFER_MAX_DAYS) return { error: `Uma oferta pode durar até ${OFFER_MAX_DAYS} dias. Confira as datas.` };
  const prices: Record<string, number> = {};
  for (const [id, value] of Object.entries((given.prices && typeof given.prices === "object" ? given.prices : {}) as Record<string, unknown>)) {
    if (value === null || value === "") continue;
    const price = Number(String(value).replace(/\s/g, ""));
    if (!Number.isInteger(price) || price < 1 || price > PLAN_PRICE_MAX) return { error: "Os preços da oferta são números inteiros de meticais." };
    prices[id] = price;
  }
  if (Object.keys(prices).length === 0) return { error: "Indique o preço de pelo menos um plano." };
  return { offer: { name, from, until, prices } };
}

/** Why this offer can't be on these plans from today, or null. */
export function offerProblem(offer: PlanOffer, plans: Pick<PlanInfo, "id" | "name" | "price" | "priceMax" | "priceFrom">[], today: string): string | null {
  if (offerState(offer, today) === "over") return "O último dia da oferta já passou.";
  for (const id of Object.keys(offer.prices)) {
    const plan = plans.find((p) => p.id === id);
    if (!plan) return "Um dos planos já não existe. Recarregue a página.";
    if (!canHaveOffer(plan)) return `O plano ${plan.name} não tem um preço fixo, por isso não pode ter oferta.`;
    if (offerPrice(plan, offer) === null) return `O preço da oferta do plano ${plan.name} tem de ser menor do que ${formatMeticais(plan.price)} MZN.`;
  }
  return null;
}
