import type { ProgramItem } from "@/lib/invitations";
import type { WhatsAppTemplate } from "@/lib/whatsapp";
import { invitationNames } from "@/lib/couple-names";
import { getRsvpDeadline, EVENT_TIME_ZONE } from "@/lib/rsvp-deadline";
import { invitesThemselves, isBirthday, ofHonoree, relationWord } from "@/lib/invitation-types";
import { eventPathSegment } from "@/lib/customer-handle";

/**
 * The couple's approved WhatsApp templates on Meta, and how each is filled
 * in. The names, variables and bodies here must match what was submitted in
 * WhatsApp Manager exactly (language pt_PT, variable type "Name"); the
 * bodies are only used to show in the Messages tab what the guest got.
 *
 * Meta refuses a variable that is empty or holds a line break, tab or more
 * than four spaces in a row, so every value goes through cleanParam().
 */

export const META_TEMPLATE_NAMES = {
  invite: "vitana_convite_casamento",
  reminder: "vitana_lembrete_convite",
  info: "vitana_informacao_convidado",
  confirmed: "vitana_confirmacao_presenca",
  declined: "vitana_recusa_presenca",
  thankYou: "vitana_agradecimento",
  registry: "vitana_lista_presentes",
  // A birthday's own (src/lib/invitation-types.ts). The table/details
  // message is the wedding's vitana_informacao_convidado: its wording is a
  // variable. A birthday has no gift-list message.
  birthdayInvite: "vitana_convite_aniversario",
  birthdayReminder: "vitana_lembrete_aniversario",
  birthdayConfirmed: "vitana_confirmacao_aniversario",
  birthdayDeclined: "vitana_recusa_aniversario",
  birthdayThankYou: "vitana_agradecimento_aniversario",
} as const;

export const TEMPLATE_BODIES = {
  invite:
    "Estimado(a) {{nome}},\n\n{{casal}} têm a honra de o(a) convidar para a celebração do seu casamento, que terá lugar no dia {{data}}. Este convite é válido para {{pessoas}}.\n\nPrograma do dia (o link indica a localização de cada momento):\n– {{momento_1}}\n– {{momento_2}}\n– {{momento_3}}\n\nAgradecemos que confirme a sua presença até {{prazo}}, através dos botões abaixo.\n\nCom os melhores cumprimentos.",
  reminder:
    "Estimado(a) {{nome}},\n\nAinda não recebemos a sua resposta ao convite para o casamento de {{casal}}, que terá lugar no dia {{data}}.\n\nAgradecemos que confirme a sua presença até {{prazo}}, através dos botões abaixo, de modo a podermos concluir a organização do evento.\n\nNo seu convite pessoal encontra o programa completo e a localização de cada momento.\n\nCom os melhores cumprimentos.",
  info:
    "Estimado(a) {{nome}},\n\n{{mensagem}}\n\nA sua mesa: {{mesa}}\n\nAgradecemos a confirmação da sua presença. Todos os detalhes do dia encontram-se no seu convite, disponível no botão abaixo.\n\nCom os melhores cumprimentos.",
  confirmed:
    "Estimado(a) {{nome}},\n\nConfirmamos a sua presença no casamento de {{casal}}, que terá lugar no dia {{data}}. A sua confirmação é válida para {{pessoas}}.\n\nAgradecemos a sua resposta. Junto enviamos o seu cartão de confirmação. No seu convite, disponível no botão abaixo, encontra o programa completo e a localização de cada momento.\n\nCom os melhores cumprimentos.",
  declined:
    "Estimado(a) {{nome}},\n\nRecebemos a sua resposta ao convite para o casamento de {{casal}}, que terá lugar no dia {{data}}. Lamentamos que não possa estar presente e agradecemos que nos tenha informado.\n\nCaso a sua disponibilidade se altere, poderá atualizar a sua resposta até {{prazo}}, através do seu convite, disponível no botão abaixo.\n\nCom os melhores cumprimentos.",
  thankYou:
    "Estimado(a) {{nome}},\n\n{{casal}} agradecem, do fundo do coração, a sua presença na celebração do seu casamento, no dia {{data}}.\n\nFoi uma honra partilhar este dia tão especial consigo. O seu carinho e a sua presença tornaram-no ainda mais memorável.\n\nCom estima e gratidão.",
  // {{festa}} is "aniversário da Ayla" or "1.º aniversário da Ayla" (birthdayOccasion());
  // {{programa}} the whole programme on one line (birthdayProgramme());
  // {{anfitrioes}} who invites, with its "de": "dos pais da Ayla" (onBehalfOf());
  // {{quem_convida}} who invites with its verb, "Luísa e Benjamim têm" or "Luísa tem" (hostsClause()).
  // The invitation's {{festa}} says who the honoree is to them when the owner
  // chose it ("1.º aniversário do seu filho Elon", invitationOccasion()).
  birthdayInvite:
    "Olá {{nome}},\n\n{{quem_convida}} o prazer de o(a) convidar para o {{festa}}, no dia {{data}}. Este convite é válido para {{pessoas}}.\n\nPrograma (o link indica a localização): {{programa}}\n\nAgradecemos que confirme a sua presença até {{prazo}}, através dos botões abaixo.\n\nCom carinho.",
  birthdayReminder:
    "Olá {{nome}},\n\nAinda não recebemos a sua resposta ao convite {{anfitrioes}} para o {{festa}}, no dia {{data}}.\n\nAgradecemos que confirme a sua presença até {{prazo}}, através dos botões abaixo.\n\nNo seu convite pessoal encontra o programa e a localização da festa.\n\nCom carinho.",
  birthdayConfirmed:
    "Olá {{nome}},\n\nConfirmamos a sua presença no {{festa}}, no dia {{data}}. A sua confirmação é válida para {{pessoas}}.\n\nObrigado pela sua resposta! Junto enviamos o seu cartão de confirmação. No seu convite, disponível no botão abaixo, encontra o programa e a localização da festa.\n\nAté breve!",
  birthdayDeclined:
    "Olá {{nome}},\n\nRecebemos a sua resposta ao convite para o {{festa}}, no dia {{data}}. Temos pena que não possa vir e agradecemos que nos tenha avisado.\n\nSe a sua disponibilidade mudar, poderá atualizar a resposta até {{prazo}}, através do seu convite, disponível no botão abaixo.\n\nCom carinho.",
  birthdayThankYou:
    "Olá {{nome}},\n\nEm nome {{anfitrioes}}, muito obrigado por ter vindo ao {{festa}}, no dia {{data}}.\n\nFoi uma alegria celebrar este dia consigo. O seu carinho tornou-o ainda mais especial.\n\nCom carinho e gratidão.",
  registry:
    "Estimado(a) {{nome}},\n\nInformamos que a lista de presentes do casamento de {{casal}}, que terá lugar no dia {{data}}, já se encontra disponível na {{loja}}, em nome dos noivos.\n\nA sua presença é o maior presente, mas, caso pretenda oferecer uma lembrança, poderá escolhê-la nesta lista. No seu convite, disponível no botão abaixo, encontra todos os detalhes do dia.\n\nCom os melhores cumprimentos.",
} as const;

/** What the templates need of the invitation. `programItems` as stored (JSON) or parsed. */
export interface TemplateInvitation {
  slug?: string | null;
  /** A birthday's "Quem convida" ("Os pais da Ayla"), for {{anfitrioes}} and {{quem_convida}}. */
  hostsLine?: string | null;
  /** Who the honoree is to the hosts ("filho"…), for the invitation's {{festa}}. */
  honoreeRelation?: string | null;
  /** The owner's handle on the shared app: links are /{handle}/{event}/{guest} (src/lib/customer-handle.ts). */
  ownerHandle?: string | null;
  /** "wedding" or "birthday" (src/lib/invitation-types.ts): which set of templates. */
  type?: string | null;
  honoreeName?: string | null;
  honoreePronoun?: string | null;
  honoreeAge?: number | null;
  groomName?: string | null;
  brideName?: string | null;
  nameOrder?: string | null;
  eventDate?: Date | string | null;
  rsvpDeadlineDate?: Date | string | null;
  location?: string | null;
  showProgram?: boolean | null;
  programItems?: ProgramItem[] | string | null;
  /** The shop holding the couple's gift list (Settings > Lista de Presentes). */
  registryStore?: string | null;
}

export interface TemplateGuest {
  id: string;
  name: string;
  slug?: string | null;
}

/** One line, never empty: what Meta accepts in a variable. */
export function cleanParam(value: string | null | undefined): string {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  return text || "—";
}

function fill(body: string, params: Record<string, string>): string {
  return body.replace(/\{\{(\w+)\}\}/g, (match, name: string) => params[name] ?? match);
}

function plural(count: number): string {
  return `${count} ${count === 1 ? "pessoa" : "pessoas"}`;
}

/**
 * "28 de novembro de 2026 (sábado)", the stored date being a calendar day. The
 * weekday goes last because the approved bodies already say "no dia {{data}}".
 */
export function formatTemplateDate(eventDate: Date | string | null | undefined): string {
  if (!eventDate) return "a anunciar";
  const iso = typeof eventDate === "string" ? eventDate : eventDate.toISOString();
  const [y, m, d] = iso.split("T")[0].split("-").map(Number);
  if (!y || !m || !d) return "a anunciar";
  const date = new Date(Date.UTC(y, m - 1, d));
  const day = date.toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return `${day} (${date.toLocaleDateString("pt-PT", { weekday: "long", timeZone: "UTC" })})`;
}

/** "14 de novembro", the last day to answer; "à véspera do casamento" when there's no date at all. */
export function formatTemplateDeadline(inv: TemplateInvitation): string {
  const deadline = getRsvpDeadline(inv);
  if (!deadline) return isBirthday(inv) ? "à véspera da festa" : "à véspera do casamento";
  return deadline.date.toLocaleDateString("pt-PT", { day: "numeric", month: "long", timeZone: EVENT_TIME_ZONE });
}

function coupleNames(inv: TemplateInvitation): string {
  return invitationNames(inv);
}

/**
 * A birthday's {{anfitrioes}}: who invites, with the "de" the sentence needs
 * already joined to it ("em nome dos pais da Ayla", "ao convite da Joana"),
 * so the body never has to agree a verb or contract a "de" with whatever the
 * owner typed. Meta refuses an empty variable, so with no "Quem convida" it's
 * the honoree's family.
 */
export function onBehalfOf(inv: TemplateInvitation): string {
  const hosts = inv.hostsLine?.replace(/\s+/g, " ").trim();
  if (!hosts) return invitesThemselves(inv) ? ofHonoree(inv) : `da família ${ofHonoree(inv)}`;
  const article = hosts.match(/^(os|as|o|a) (.+)$/i);
  return article ? `d${article[1].toLowerCase()} ${article[2]}` : `de ${hosts}`;
}

/**
 * A birthday invitation's {{quem_convida}}: who invites, with the verb that
 * agrees with them, "Luísa e Benjamim têm" or "Luísa tem", since a template
 * can't switch its own words. Several people ("… e …", "Os …", "As …") take
 * "têm"; anyone else "tem". With nothing typed: the honoree when they invite
 * to their own birthday, else their family.
 */
export function hostsClause(inv: TemplateInvitation): string {
  const typed = inv.hostsLine?.replace(/\s+/g, " ").replace(/ & /g, " e ").trim();
  const hosts = typed || (invitesThemselves(inv) ? inv.honoreeName?.trim() || "" : `Os familiares ${ofHonoree(inv)}`);
  const plural = /^(os|as) /i.test(hosts) || / e /i.test(hosts);
  return `${hosts[0]?.toUpperCase() ?? ""}${hosts.slice(1)} ${plural ? "têm" : "tem"}`;
}

/** The invitation's {{festa}}: with the relation when chosen, "1.º aniversário do seu filho Elon Chambule"; else as birthdayOccasion(). */
export function invitationOccasion(inv: TemplateInvitation): string {
  const age = inv.honoreeAge && inv.honoreeAge > 0 ? `${inv.honoreeAge}.º ` : "";
  if (invitesThemselves(inv)) return `seu ${age}aniversário`;
  const relation = relationWord(inv);
  if (!relation) return birthdayOccasion(inv);
  const own = inv.honoreePronoun === "ela" ? "da sua" : "do seu";
  return `${age}aniversário ${own} ${relation} ${inv.honoreeName?.trim() ?? ""}`.trim();
}

/** A birthday's {{festa}}: "aniversário da Ayla", or "1.º aniversário da Ayla" with an age. */
export function birthdayOccasion(inv: TemplateInvitation): string {
  const age = inv.honoreeAge && inv.honoreeAge > 0 ? `${inv.honoreeAge}.º ` : "";
  return `${age}aniversário ${ofHonoree(inv)}`;
}

function parseProgram(items: TemplateInvitation["programItems"]): ProgramItem[] {
  if (Array.isArray(items)) return items;
  if (!items) return [];
  try {
    const parsed = JSON.parse(items);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** The map link for a place: the one the couple saved, else a Google Maps search for it. */
export function mapLink(map: string | null | undefined, location: string | null | undefined): string {
  const saved = map?.trim();
  if (saved) return saved;
  const place = location?.trim();
  return place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` : "";
}

/** The guest's own invitation, relative to the instance (the template holds the domain). */
export function inviteUrlSuffix(inv: TemplateInvitation, guest: TemplateGuest): string {
  return `${eventPathSegment(inv)}/${guest.slug ?? ""}`;
}

/**
 * The invitation template's three programme lines, "9:00 · Cerimónia
 * Religiosa: <map link>", one per moment. A fourth moment and beyond share
 * the last line; with fewer than three, the rest point at the invitation,
 * since Meta won't send an empty variable.
 */
export function programMoments(inv: TemplateInvitation, inviteLink: string): [string, string, string] {
  const lines = programLines(inv);
  if (lines.length > 3) lines.splice(2, lines.length - 2, lines.slice(2).join(" | "));
  while (lines.length < 3) lines.push(`Mais detalhes no seu convite: ${inviteLink}`);
  return [cleanParam(lines[0]), cleanParam(lines[1]), cleanParam(lines[2])];
}

/** One "9:00 · Cerimónia: <map link>" per moment; the invitation's place when there are none. */
function programLines(inv: TemplateInvitation): string[] {
  const items = inv.showProgram === false ? [] : parseProgram(inv.programItems);
  const lines = items
    .map((item) => {
      const label = [item.time?.trim(), item.title?.trim()].filter(Boolean).join(" · ") || item.location?.trim() || "";
      if (!label) return "";
      const link = mapLink(item.map, item.location);
      return link ? `${label}: ${link}` : label;
    })
    .filter(Boolean);
  if (lines.length === 0 && inv.location?.trim()) {
    lines.push(`Local: ${inv.location.trim()}: ${mapLink(null, inv.location)}`);
  }
  return lines;
}

/**
 * A birthday's programme in one variable, "15:00 · Festa: <map link>", its
 * moments joined with " | " (Meta refuses a line break in a variable). A
 * party usually has one or two moments, so it has no fixed three lines to
 * pad out; with none, the invitation's link.
 */
export function birthdayProgramme(inv: TemplateInvitation, inviteLink: string): string {
  const lines = programLines(inv);
  return cleanParam(lines.length ? lines.join(" | ") : `Todos os detalhes no seu convite: ${inviteLink}`);
}

export type RsvpButtonAnswer = "CONFIRMED" | "DECLINED";

/** What a quick-reply button carries back in the webhook. */
export function rsvpButtonPayload(guestId: string, answer: RsvpButtonAnswer): string {
  return `rsvp:${guestId}:${answer}`;
}

export function parseRsvpButtonPayload(payload: string | null | undefined): { guestId: string; answer: RsvpButtonAnswer } | null {
  const match = payload?.match(/^rsvp:([A-Za-z0-9_-]+):(CONFIRMED|DECLINED)$/);
  return match ? { guestId: match[1], answer: match[2] as RsvpButtonAnswer } : null;
}

function template(
  key: keyof typeof META_TEMPLATE_NAMES,
  params: Record<string, string>,
  extras: { imageHeader?: boolean; quickReplies?: string[]; urlSuffix?: string } = {},
): WhatsAppTemplate {
  const cleaned = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, cleanParam(v)]));
  return {
    name: META_TEMPLATE_NAMES[key],
    params: cleaned,
    imageHeader: extras.imageHeader ?? false,
    quickReplies: extras.quickReplies,
    urlSuffix: extras.urlSuffix,
    preview: fill(TEMPLATE_BODIES[key], cleaned),
  };
}

function rsvpButtons(guest: TemplateGuest): string[] {
  return [rsvpButtonPayload(guest.id, "CONFIRMED"), rsvpButtonPayload(guest.id, "DECLINED")];
}

/** The invitation: image (the guest's invite), programme with maps, confirm/decline buttons. */
export function inviteTemplate(inv: TemplateInvitation, guest: TemplateGuest & { count: number }, inviteLink: string): WhatsAppTemplate {
  const birthday = isBirthday(inv);
  const [m1, m2, m3] = programMoments(inv, inviteLink);
  return template(birthday ? "birthdayInvite" : "invite", {
    nome: guest.name,
    ...(birthday ? { quem_convida: hostsClause(inv), festa: invitationOccasion(inv) } : { casal: coupleNames(inv) }),
    data: formatTemplateDate(inv.eventDate),
    pessoas: plural(Math.max(1, guest.count || 1)),
    ...(birthday
      ? { programa: birthdayProgramme(inv, inviteLink) }
      : { momento_1: m1, momento_2: m2, momento_3: m3 }),
    prazo: formatTemplateDeadline(inv),
  }, { imageHeader: true, quickReplies: rsvpButtons(guest), urlSuffix: inviteUrlSuffix(inv, guest) });
}

/**
 * The invitation's text for sending by hand: the approved one, but its
 * programme names the places instead of linking to maps. WhatsApp previews a
 * message's first link, which has to be the guest's own invitation (it has
 * the maps), not Google Maps. A place shared by every moment is said once.
 */
export function inviteTextByHand(inv: TemplateInvitation, guest: TemplateGuest & { count: number }): string {
  const items = (inv.showProgram === false ? [] : parseProgram(inv.programItems))
    .map((item) => ({ label: [item.time?.trim(), item.title?.trim()].filter(Boolean).join(" · "), place: item.location?.trim() ?? "" }))
    .filter((item) => item.label || item.place);
  const places = new Set(items.map((item) => item.place));
  const shared = items.length === 0 ? inv.location?.trim() : places.size === 1 ? [...places][0] : "";
  const lines = items.map((item) => `– ${[item.label, item.place !== shared && item.place].filter(Boolean).join(", ")}`).filter((line) => line !== "– ");
  const block = [
    lines.length > 0 && `${isBirthday(inv) ? "Programa" : "Programa do dia"}:\n${lines.join("\n")}`,
    shared && `Local: ${shared}`,
  ].filter(Boolean).join("\n\n");
  const body = TEMPLATE_BODIES[isBirthday(inv) ? "birthdayInvite" : "invite"];
  const [before, after] = body.split(/Programa[^\n]*(?:\n–[^\n]*)*\n\n/);
  const { params } = inviteTemplate(inv, guest, "");
  return fill(before, params) + (block && `${block}\n\n`) + fill(after, params);
}

/** The reminder to a guest who hasn't answered: same buttons, no image. */
export function reminderTemplate(inv: TemplateInvitation, guest: TemplateGuest): WhatsAppTemplate {
  const birthday = isBirthday(inv);
  return template(birthday ? "birthdayReminder" : "reminder", {
    nome: guest.name,
    ...(birthday ? { festa: birthdayOccasion(inv), anfitrioes: onBehalfOf(inv) } : { casal: coupleNames(inv) }),
    data: formatTemplateDate(inv.eventDate),
    prazo: formatTemplateDeadline(inv),
  }, { quickReplies: rsvpButtons(guest), urlSuffix: inviteUrlSuffix(inv, guest) });
}

/** "será revelada em breve" until the table is assigned and revealed. */
export const TABLE_NOT_REVEALED = "será revelada em breve";

/**
 * For a guest who confirmed: their table, once revealed (`kind: "table"`),
 * or the day's details sent from the Messages tab (`kind: "details"`).
 */
export function infoTemplate(inv: TemplateInvitation, guest: TemplateGuest, kind: "table" | "details", tableName: string | null): WhatsAppTemplate {
  const event = isBirthday(inv) ? `${birthdayOccasion(inv)}` : `casamento de ${coupleNames(inv)}`;
  const mensagem = kind === "table"
    ? `Informamos que o mapa de mesas do ${event} já se encontra disponível.`
    : isBirthday(inv)
      ? `Aproxima-se o ${event} e será uma alegria contar com a sua presença.`
      : `Aproxima-se o ${event} e será uma honra contar com a sua presença.`;
  return template("info", {
    nome: guest.name,
    mensagem,
    mesa: tableName?.trim() || TABLE_NOT_REVEALED,
  }, { urlSuffix: inviteUrlSuffix(inv, guest) });
}

/** The reply to a confirmation, with the confirmation card as its image. */
export function confirmedTemplate(inv: TemplateInvitation, guest: TemplateGuest, peopleComing: number): WhatsAppTemplate {
  const birthday = isBirthday(inv);
  return template(birthday ? "birthdayConfirmed" : "confirmed", {
    nome: guest.name,
    ...(birthday ? { festa: birthdayOccasion(inv) } : { casal: coupleNames(inv) }),
    data: formatTemplateDate(inv.eventDate),
    pessoas: plural(Math.max(1, peopleComing)),
  }, { imageHeader: true, urlSuffix: inviteUrlSuffix(inv, guest) });
}

/** The reply to a guest who can't come. */
export function declinedTemplate(inv: TemplateInvitation, guest: TemplateGuest): WhatsAppTemplate {
  const birthday = isBirthday(inv);
  return template(birthday ? "birthdayDeclined" : "declined", {
    nome: guest.name,
    ...(birthday ? { festa: birthdayOccasion(inv) } : { casal: coupleNames(inv) }),
    data: formatTemplateDate(inv.eventDate),
    prazo: formatTemplateDeadline(inv),
  }, { urlSuffix: inviteUrlSuffix(inv, guest) });
}

/** The thank-you a few days after the wedding. */
export function thankYouTemplate(inv: TemplateInvitation, guest: TemplateGuest): WhatsAppTemplate {
  const birthday = isBirthday(inv);
  return template(birthday ? "birthdayThankYou" : "thankYou", {
    nome: guest.name,
    ...(birthday ? { festa: birthdayOccasion(inv), anfitrioes: onBehalfOf(inv) } : { casal: coupleNames(inv) }),
    data: formatTemplateDate(inv.eventDate),
  }, { urlSuffix: inviteUrlSuffix(inv, guest) });
}

/**
 * Tells a guest the gift list is ready at the shop the couple chose
 * (`registryStore`), in the same voice as the other templates. Sent on purpose from the Messages tab ("Lista de
 * presentes"), never picked by chooseGuestTemplate(); null without a shop.
 */
export function registryTemplate(inv: TemplateInvitation, guest: TemplateGuest): WhatsAppTemplate | null {
  const loja = inv.registryStore?.trim();
  // Worded for a wedding ("em nome dos noivos"); a birthday has none.
  if (!loja || isBirthday(inv)) return null;
  return template("registry", {
    nome: guest.name,
    casal: coupleNames(inv),
    data: formatTemplateDate(inv.eventDate),
    loja,
  }, { urlSuffix: inviteUrlSuffix(inv, guest) });
}

/** Who the gift-list message may go to: a guest who confirmed, or one who
 * hasn't answered but was already reached (so it never goes before the invitation). */
export function canReceiveRegistryMessage(guest: { status: string }, reached: boolean): boolean {
  return guest.status === "CONFIRMED" || (guest.status === "PENDING" && reached);
}

/**
 * The template a message from the Messages tab goes as, whether sent by
 * WhatsApp or by hand: the invitation to a guest never reached before, the
 * reminder to one who was but hasn't answered, the day's details (and their
 * table, once revealed) to one who confirmed. Null for a guest who declined:
 * there's no template for them. The server decides `reached` from the
 * guest's sent messages (src/lib/whatsapp-guest-template.ts); the dashboard
 * from their last one.
 */
export function chooseGuestTemplate(
  inv: TemplateInvitation,
  guest: TemplateGuest & { count: number; status: string },
  { reached, tableName, inviteLink }: { reached: boolean; tableName: string | null; inviteLink: string },
): WhatsAppTemplate | null {
  if (guest.status === "CONFIRMED") return infoTemplate(inv, guest, "details", tableName);
  if (guest.status !== "PENDING") return null;
  return reached ? reminderTemplate(inv, guest) : inviteTemplate(inv, guest, inviteLink);
}
