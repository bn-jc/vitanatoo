import { invitationType } from "@/lib/invitation-types";
import { accountPlanCovers, planMovesAlong, type PlanInfo } from "@/lib/plans";

/**
 * /admin's customer list: what a row says, what the search, filters and order
 * find (worked out on the server, so over every customer), and the message
 * that hands an account over.
 */
export interface AdminInvitation {
  id: string;
  title: string | null;
  type: string | null;
  status: string;
  eventDate: string | null;
  slug: string | null;
  ownerHandle: string | null;
  previewCode: string | null;
  brideName: string | null;
  groomName: string | null;
  honoreeName: string | null;
  guests: number;
  /** How many people those guests add up to (each one's party size): what a plan limits. */
  people: number;
  /** Its plan (src/lib/event-plan.ts), the people paid for on top of it, and the invitation it's an extra date of. */
  planId: string | null;
  planGrantedAt: string | null;
  extraGuests: number;
  extraDateOfId: string | null;
}

export interface AdminCustomer {
  id: string;
  handle: string | null;
  name: string | null;
  phone: string;
  /** Other numbers that log in to this account (src/lib/login-phones.ts). */
  extraPhones: string[];
  /** One of ours (ADMIN_PHONES): it can't have other numbers. */
  isAdmin: boolean;
  email: string | null;
  createdAt: string;
  /** The account's own plan, from before each event had its own (src/lib/plan-limits.ts). */
  planId: string | null;
  planGrantedAt: string | null;
  invitations: AdminInvitation[];
}

export type CustomerFilter = "all" | "no-plan" | "unpublished" | "unpaid-day";
export type CustomerSort = "newest" | "event" | "name";

/** What /admin asks the list for. */
export interface CustomerQuery {
  search: string;
  filter: CustomerFilter;
  /** Only customers with this plan on some invitation (or the account); "" for any. */
  plan: string;
  sort: CustomerSort;
}

export const EVERY_CUSTOMER: CustomerQuery = { search: "", filter: "all", plan: "", sort: "newest" };
/** How many customers the list shows at first, and adds with "Mostrar mais". */
export const CUSTOMERS_STEP = 25;

/** What finding and ordering customers needs of each. */
export type ListedCustomer = Pick<AdminCustomer, "id" | "name" | "handle" | "email" | "phone" | "extraPhones" | "isAdmin" | "planId"> & {
  invitations: Pick<AdminInvitation, "title" | "brideName" | "groomName" | "honoreeName" | "status" | "eventDate" | "planId" | "extraDateOfId">[];
};

/** A stored Mozambican number as people write it: "84 123 4567". */
export function formatPhone(phone: string): string {
  return /^\d{9}$/.test(phone) ? `${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5)}` : phone;
}

/** What we call a customer: their name, or their number without one. */
export const customerLabel = (c: Pick<AdminCustomer, "name" | "phone">) => c.name || formatPhone(c.phone);

type Planned = Pick<AdminCustomer, "planId"> & { invitations: Pick<AdminInvitation, "planId">[] };

/** Whether anything of theirs has a plan: an invitation, or the account itself (from before events had theirs). */
export const hasPlan = (c: Planned) => !!c.planId || c.invitations.some((i) => i.planId);

/** A customer's plans as their row shows them: their invitations', or the account's own. */
export function planLabel(c: Planned & Pick<AdminCustomer, "isAdmin">, plans: Pick<PlanInfo, "id" | "name">[] | null): string {
  if (!hasPlan(c)) return c.isAdmin ? "Administração" : "Grátis";
  const ids = c.invitations.flatMap((i) => i.planId ?? []);
  const names = [...new Set(ids.length ? ids : [c.planId])].map((id) => plans?.find((p) => p.id === id)?.name).filter(Boolean);
  return names.join(", ") || "Com plano";
}

/** Why an invitation can't move to this customer, or null. The server checks again (src/lib/move-invitation.ts). */
export function moveProblem(to: Pick<AdminCustomer, "handle">): string | null {
  return to.handle ? null : "Este cliente não tem endereço, por isso não pode receber convites.";
}

/** Whether an invitation will have a plan once it's in this customer's account (as moveInvitation() decides it). */
export function hasPlanAfterMove(to: AdminCustomer, plans: PlanInfo[] | null, inv: AdminInvitation): boolean {
  if (planMovesAlong(plans?.find((p) => p.id === inv.planId))) return true;
  const own = plans?.find((p) => p.id === to.planId);
  return !!own && accountPlanCovers(own, { type: invitationType(inv), people: inv.people }, to.invitations.filter((i) => i.planId).length);
}

export function matchesFilter(c: Pick<ListedCustomer, "planId" | "isAdmin" | "invitations">, filter: CustomerFilter, today: string): boolean {
  if (filter === "no-plan") return !hasPlan(c) && !c.isAdmin;
  if (filter === "unpublished") return c.invitations.length > 0 && c.invitations.every((i) => i.status !== "PUBLISHED");
  if (filter === "unpaid-day") return hasUnpaidDay(c, today);
  return true;
}

/** Whether they added another day to an event (src/lib/event-plan.ts), still to come, that we haven't given its plan. */
export function hasUnpaidDay(c: { invitations: Pick<AdminInvitation, "extraDateOfId" | "planId" | "eventDate">[] }, today: string): boolean {
  return c.invitations.some((i) => i.extraDateOfId && !i.planId && (!i.eventDate || i.eventDate.slice(0, 10) >= today));
}

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Whether every word typed is in the customer's name, address, email or invitations, or it's (part of) one of their numbers. */
export function matchesSearch(c: ListedCustomer, search: string): boolean {
  const query = plain(search);
  if (!query) return true;
  if (/^[+\d\s()-]+$/.test(query)) {
    const digits = query.replace(/\D/g, "").replace(/^258(?=\d)/, "");
    if (digits && [c.phone, ...c.extraPhones].some((p) => p.includes(digits))) return true;
  }
  const text = plain([
    c.name, c.handle, c.email,
    ...c.invitations.flatMap((i) => [i.title, i.brideName, i.groomName, i.honoreeName]),
  ].filter(Boolean).join(" "));
  return query.split(/\s+/).every((word) => text.includes(word));
}

/** The customer's next event from `today` ("2027-06-12") on, or null. */
export function nextEventDate(c: { invitations: Pick<AdminInvitation, "eventDate">[] }, today: string): string | null {
  return c.invitations.map((i) => i.eventDate?.slice(0, 10) ?? "").filter((day) => day >= today && day).sort()[0] ?? null;
}

/**
 * The customers a query finds, in its order, out of all of them (newest
 * first): the first `take`, plus `keep`, one that was just changed, which
 * stays in sight even if the query would now leave it out.
 */
export function findCustomers(all: ListedCustomer[], query: CustomerQuery, { take, keep, today }: { take: number; keep?: string; today: string }) {
  const found = all.filter((c) => matchesSearch(c, query.search) && (!query.plan || c.planId === query.plan || c.invitations.some((i) => i.planId === query.plan)));
  const matching = new Set(found.filter((c) => matchesFilter(c, query.filter, today)).map((c) => c.id));
  const listed = all.filter((c) => matching.has(c.id) || c.id === keep);
  if (query.sort === "name") {
    listed.sort((a, b) => (a.name ? 0 : 1) - (b.name ? 0 : 1) || (a.name ?? "").localeCompare(b.name ?? "", "pt"));
  } else if (query.sort === "event") {
    // Nothing coming up goes last, in the order it had.
    const day = new Map(listed.map((c) => [c.id, nextEventDate(c, today) ?? "9999"]));
    listed.sort((a, b) => day.get(a.id)!.localeCompare(day.get(b.id)!));
  }
  const count = (filter: CustomerFilter) => found.filter((c) => matchesFilter(c, filter, today)).length;
  return {
    ids: listed.filter((c, i) => i < take || c.id === keep).map((c) => c.id),
    matching: matching.size,
    counts: { all: count("all"), "no-plan": count("no-plan"), unpublished: count("unpublished"), "unpaid-day": count("unpaid-day") } satisfies Record<CustomerFilter, number>,
  };
}

/** "1 publicado, 2 rascunhos", or "Sem convites". */
export function invitationsLine(invitations: Pick<AdminInvitation, "status">[]): string {
  const published = invitations.filter((i) => i.status === "PUBLISHED").length;
  const drafts = invitations.length - published;
  return [
    published && `${published} ${published === 1 ? "publicado" : "publicados"}`,
    drafts && `${drafts} ${drafts === 1 ? "rascunho" : "rascunhos"}`,
  ].filter(Boolean).join(", ") || "Sem convites";
}

/** The message that hands an account to its customer: where to log in, with which number, and where their invitations live. */
export function welcomeMessage(c: { name: string | null; handle: string | null; phone: string; extraPhones?: string[] }, siteUrl: string): string {
  const phones = [c.phone, ...(c.extraPhones ?? [])].map(formatPhone);
  const numbers = phones.length === 1
    ? `o número ${phones[0]}`
    : `um destes números: ${phones.slice(0, -1).join(", ")} ou ${phones[phones.length - 1]}`;
  return [
    `Olá${c.name ? ` ${c.name.split(" ")[0]}` : ""}! A sua conta no Vitana.rsvp está pronta.`,
    "",
    `Entre em ${siteUrl}/login com ${numbers}. Recebe um código por WhatsApp.`,
    ...(c.handle ? [`Os seus convites ficam em ${siteUrl}/${c.handle}/…`] : []),
  ].join("\n");
}
