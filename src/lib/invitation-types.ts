/**
 * What an invitation celebrates. Every invitation made before types existed is
 * a "wedding"; a "birthday" is an invitation to a birthday party, with RSVP,
 * guest links and the dashboard exactly as for a wedding. The type decides the
 * sections the invitation has, the fixed texts guests see where the couple
 * can't type their own, the mural's emojis, and who the invitation is about
 * (the couple's names for a wedding; `honoreeName` for a birthday, never the
 * bride/groom fields). See docs/PLAN-self-service.md, "Invitation types".
 */

import { getTemplate } from "@/lib/templates";

export const INVITATION_TYPES = ["wedding", "birthday"] as const;
export type InvitationType = (typeof INVITATION_TYPES)[number];

export function isInvitationType(value: unknown): value is InvitationType {
  return typeof value === "string" && (INVITATION_TYPES as readonly string[]).includes(value);
}

/** The invitation's type; anything unknown or missing reads as a wedding. */
export function invitationType(inv: { type?: string | null } | null | undefined): InvitationType {
  return isInvitationType(inv?.type) ? inv.type : "wedding";
}

export function isBirthday(inv: { type?: string | null } | null | undefined): boolean {
  return invitationType(inv) === "birthday";
}

/** How the birthday person is referred to, for "da Ayla" / "do Rui". */
export const HONOREE_PRONOUNS = ["ela", "ele"] as const;
export type HonoreePronoun = (typeof HONOREE_PRONOUNS)[number];

export function isHonoreePronoun(value: unknown): value is HonoreePronoun {
  return typeof value === "string" && (HONOREE_PRONOUNS as readonly string[]).includes(value);
}

export const HONOREE_NAME_MAX_LENGTH = 60;
export const HOSTS_LINE_MAX_LENGTH = 80;
export const HONOREE_AGE_MAX = 120;

/** A whole number of years, 1 to 120. */
export function isHonoreeAge(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= HONOREE_AGE_MAX;
}

/** "1 ano", "40 anos"; "" without an age. */
export function ageLabel(age?: number | null): string {
  if (!isHonoreeAge(age)) return "";
  return `${age} ${age === 1 ? "ano" : "anos"}`;
}

interface HonoreeFields {
  honoreeName?: string | null;
  honoreePronoun?: string | null;
}

/** The birthday person's name, trimmed; "" when not set. */
export function honoreeName(inv: HonoreeFields): string {
  return (inv.honoreeName ?? "").trim();
}

/** The Portuguese contraction before the name: "da" (ela), "do" (ele), "de" when unknown. */
function article(inv: HonoreeFields): string {
  if (inv.honoreePronoun === "ela") return "da";
  if (inv.honoreePronoun === "ele") return "do";
  return "de";
}

/** "da Ayla", "do Rui" ("de Ayla" when the pronoun isn't set). */
export function ofHonoree(inv: HonoreeFields): string {
  const name = honoreeName(inv);
  return name ? `${article(inv)} ${name}` : "";
}

/** "para a Ayla", "para o Rui" ("para Ayla" when the pronoun isn't set). */
export function forHonoree(inv: HonoreeFields): string {
  const name = honoreeName(inv);
  if (!name) return "";
  if (inv.honoreePronoun === "ela") return `para a ${name}`;
  if (inv.honoreePronoun === "ele") return `para o ${name}`;
  return `para ${name}`;
}

/** The mural's emoji row. The wedding row is the one the mural always had. */
export const WEDDING_EMOJIS = ["💍", "💖", "🥂", "🌸", "✨", "💐", "🎊", "🕊️", "🥰", "💑"];
export const BIRTHDAY_EMOJIS = ["🎂", "🎈", "🥳", "🎉", "⭐", "🍰", "🎁", "💙", "🧸", "🌟"];

export function guestbookEmojis(type: InvitationType): string[] {
  return type === "birthday" ? BIRTHDAY_EMOJIS : WEDDING_EMOJIS;
}

/** Who approves mural messages, in the "waiting for approval" notice. */
export function moderationPendingMessage(type: InvitationType): string {
  return type === "birthday"
    ? "Mensagem enviada! Aparece depois de aprovada por quem convida. 🎈"
    : "Mensagem enviada! Aguarda aprovação dos noivos para ser exibida. 🕊️";
}

/** The covers' small line above the names when the invitation sets none. */
export function defaultSplashIntro(type: InvitationType): string {
  return type === "birthday" ? "Convite de Aniversário" : "Convite de Casamento";
}

/** The seal cover's line above the names. */
export function coverEventLabel(type: InvitationType): string {
  return type === "birthday" ? "O ANIVERSÁRIO DE" : "O CASAMENTO DE";
}

/** The accessible name of the closing note's section. */
export function noteLabel(type: InvitationType): string {
  return type === "birthday" ? "Uma nota de quem convida" : "Uma nota dos noivos";
}

/** The video section's title. */
export function videoTitle(type: InvitationType): string {
  return type === "birthday" ? "Vídeo" : "Vídeo do Casal";
}

/** The hero's quote when the invitation has no message of its own. */
export function defaultHeroMessage(type: InvitationType): string {
  return type === "birthday"
    ? "A sua presença vai tornar este dia ainda mais especial. Venha celebrar connosco!"
    : "A nossa jornada juntos está prestes a começar um novo capítulo, e a vossa presença tornará este momento inesquecível.";
}

/**
 * Who the honoree is to the hosts, when the owner says (optional):
 * "proprio" when they invite to their own birthday, "conjuge" for a
 * husband or wife.
 */
export const HONOREE_RELATIONS = ["proprio", "filho", "neto", "sobrinho", "afilhado", "conjuge"] as const;
export type HonoreeRelation = (typeof HONOREE_RELATIONS)[number];

export function isHonoreeRelation(value: unknown): value is HonoreeRelation {
  return typeof value === "string" && (HONOREE_RELATIONS as readonly string[]).includes(value);
}

const RELATION_WORDS: Record<HonoreeRelation, { ele: string; ela: string }> = {
  proprio: { ele: "o próprio", ela: "a própria" },
  filho: { ele: "filho", ela: "filha" },
  neto: { ele: "neto", ela: "neta" },
  sobrinho: { ele: "sobrinho", ela: "sobrinha" },
  afilhado: { ele: "afilhado", ela: "afilhada" },
  conjuge: { ele: "marido", ela: "esposa" },
};

/** The relation as a word for this honoree: "filho"/"filha", "marido"/"esposa"…; "" when none, or when they invite themselves. */
export function relationWord(inv: { honoreeRelation?: string | null; honoreePronoun?: string | null }): string {
  if (!isHonoreeRelation(inv.honoreeRelation) || inv.honoreeRelation === "proprio") return "";
  return RELATION_WORDS[inv.honoreeRelation][inv.honoreePronoun === "ela" ? "ela" : "ele"];
}

/** Whether the honoree is the one inviting, to their own birthday. */
export function invitesThemselves(inv: { honoreeRelation?: string | null }): boolean {
  return inv.honoreeRelation === "proprio";
}

/** How the relation choice reads for the owner: "Filho", "Filha", or "Filho(a)" before ela/ele is chosen. */
export function relationLabel(relation: HonoreeRelation, pronoun?: string | null): string {
  const { ele, ela } = RELATION_WORDS[relation];
  const word = pronoun === "ela" ? ela : pronoun === "ele" ? ele : relation === "conjuge" ? "marido/esposa" : relation === "proprio" ? "o(a) próprio(a)" : `${ele}(a)`;
  return word[0].toUpperCase() + word.slice(1);
}

export interface BirthdayDetails {
  honoreeName: string;
  honoreePronoun: HonoreePronoun;
  honoreeAge?: number | null;
  hostsLine?: string | null;
  honoreeRelation?: HonoreeRelation | null;
  /** A birthday template's id (templatesFor("birthday")); "festa" otherwise. */
  templateId?: string | null;
}

/**
 * What a new birthday invitation starts with: its type and birthday fields,
 * birthday wording in the texts the owner can still change in Settings, and
 * no wedding sections (couple, parents, story, gift list, tables).
 */
export function birthdayInvitationDefaults(details: BirthdayDetails): Record<string, unknown> {
  const name = details.honoreeName.trim();
  const who = { honoreeName: name, honoreePronoun: details.honoreePronoun };
  return {
    type: "birthday",
    honoreeName: name,
    honoreePronoun: details.honoreePronoun,
    honoreeAge: isHonoreeAge(details.honoreeAge) ? details.honoreeAge : null,
    hostsLine: details.hostsLine?.trim() || null,
    honoreeRelation: isHonoreeRelation(details.honoreeRelation) ? details.honoreeRelation : null,
    title: `Aniversário ${ofHonoree(who)}`,
    // The bride/groom fields are required columns; a birthday leaves them empty.
    brideName: "",
    groomName: "",
    brideImage: null,
    groomImage: null,
    splashImage: null,
    storyImage: null,
    galleryImages: [],
    templateId: details.templateId || "festa",
    // A template with a cover of its own (Princesa de Deus) starts on it.
    ...(getTemplate(details.templateId || "festa").styles.splash ? { splashStyle: getTemplate(details.templateId || "festa").styles.splash } : {}),
    // The name is the headline: "Convidamos para o aniversário da" / "Ayla".
    welcomeText: `Convidamos para o aniversário ${ofHonoree(who).split(" ")[0]}`,
    eventTitle: name.split(/\s+/)[0],
    splashIntro: "Convite de Aniversário",
    splashButton: "Abrir o convite",
    rsvpTitle: "Confirme a sua presença",
    messagesTitle: `Mensagens ${forHonoree(who)}`,
    galleryTitle: "Momentos",
    programTitle: "Programa",
    message: defaultHeroMessage("birthday"),
    showParents: false,
    showStory: false,
    showRegistry: false,
    showSeating: false,
    showVideo: false,
    showCountdown: true,
    showGuestbook: true,
    showGallery: true,
    showProgram: true,
    programItems: [{ id: "1", time: "15:00", title: "Festa", location: "" }],
    coupleTitle: "",
    coupleSubtitle: "",
    requireMessageModeration: true,
  };
}

/**
 * The wedding wording a birthday must never show: the database's defaults for
 * the cover and opening texts ("Casamento", "Convite de Casamento", "Convidam
 * vos ao"), which a birthday gets when it's created without them (the API, an
 * older wizard) or when Settings fills in a blank one.
 */
export const WEDDING_TEXT_DEFAULTS = {
  eventTitle: "Casamento",
  splashIntro: "Convite de Casamento",
  welcomeText: "Convidam vos ao",
} as const;

type BirthdayTextField = keyof typeof WEDDING_TEXT_DEFAULTS;

/**
 * For a birthday, the birthday wording (as `birthdayInvitationDefaults()`
 * starts it) for each of those texts that is blank, missing or still the
 * wedding default; nothing for a wedding, or for a text the owner wrote.
 */
export function birthdayTextFixes(
  inv: HonoreeFields & { type?: string | null } & Partial<Record<BirthdayTextField, string | null>>,
): Partial<Record<BirthdayTextField, string>> {
  if (invitationType(inv) !== "birthday") return {};
  const name = honoreeName(inv);
  const wanted: Record<BirthdayTextField, string> = {
    eventTitle: name.split(/\s+/)[0] ?? "",
    splashIntro: "Convite de Aniversário",
    welcomeText: ["Convidamos para o aniversário", ofHonoree(inv).split(" ")[0]].filter(Boolean).join(" "),
  };
  const fixes: Partial<Record<BirthdayTextField, string>> = {};
  for (const key of Object.keys(wanted) as BirthdayTextField[]) {
    const current = inv[key]?.trim();
    if ((!current || current === WEDDING_TEXT_DEFAULTS[key]) && wanted[key]) fixes[key] = wanted[key];
  }
  return fixes;
}

/**
 * Checks and tidies the type and birthday fields of an invitation being
 * created (`current` undefined) or saved (`current` its stored type), in
 * place: trims the texts and turns blanks into null. Returns the error to show,
 * or null. A saved invitation keeps its type: a wedding can't turn into a
 * birthday or back, since its guests, wording and messages belong to one.
 */
export function validateInvitationTypeFields(
  data: Record<string, unknown>,
  current?: InvitationType,
): string | null {
  if (data.type !== undefined) {
    if (!isInvitationType(data.type)) return "Tipo de convite inválido.";
    if (current && data.type !== current) return "O tipo do convite não pode ser mudado.";
  }
  const type: InvitationType = current ?? (isInvitationType(data.type) ? data.type : "wedding");

  for (const [field, max, label] of [
    ["honoreeName", HONOREE_NAME_MAX_LENGTH, "O nome do aniversariante"],
    ["hostsLine", HOSTS_LINE_MAX_LENGTH, "Quem convida"],
  ] as const) {
    const value = data[field];
    if (value === undefined) continue;
    if (value !== null && typeof value !== "string") return `${label} é inválido.`;
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (trimmed.length > max) return `${label} pode ter até ${max} caracteres.`;
    data[field] = trimmed || null;
  }
  if (data.honoreePronoun !== undefined && data.honoreePronoun !== null && !isHonoreePronoun(data.honoreePronoun)) {
    return "Escolha «ela» ou «ele».";
  }
  if (data.honoreeRelation === "") data.honoreeRelation = null;
  if (data.honoreeRelation !== undefined && data.honoreeRelation !== null && !isHonoreeRelation(data.honoreeRelation)) {
    return "Parentesco inválido.";
  }
  if (data.honoreeAge !== undefined && data.honoreeAge !== null && !isHonoreeAge(data.honoreeAge)) {
    return `A idade deve ser um número de 1 a ${HONOREE_AGE_MAX}.`;
  }

  if (type === "birthday") {
    const creating = current === undefined;
    if ((creating || data.honoreeName !== undefined) && !data.honoreeName) {
      return "Escreva o nome do aniversariante.";
    }
  }
  return null;
}

/**
 * The types with their own approved WhatsApp templates
 * (src/lib/whatsapp-templates.ts, META_TEMPLATE_NAMES). Meta only delivers
 * approved templates, so a type added later stays off WhatsApp until its
 * set is written and approved.
 */
export const WHATSAPP_TEMPLATE_TYPES: InvitationType[] = ["wedding", "birthday"];

/** Whether the invitation's guests can get WhatsApp messages from the app. */
export function canSendWhatsAppTemplates(inv: { type?: string | null }): boolean {
  return WHATSAPP_TEMPLATE_TYPES.includes(invitationType(inv));
}

/** Why a guest's WhatsApp can't go, for the dashboard. */
export const WHATSAPP_NOT_FOR_TYPE =
  "O envio por WhatsApp ainda não está disponível para este tipo de convite. Copie o link do convidado e envie-o à mão.";

/**
 * The RSVP deadline a new birthday starts with, as a "YYYY-MM-DD" day: the
 * day before the party, but never a day already gone. A birthday is often
 * set up only days ahead, and the wedding default (a week before) would
 * open it with confirmations already closed. The owner can change it in
 * Settings like any other deadline.
 */
export function birthdayRsvpDeadline(eventDate: string, today: Date = new Date()): string {
  const [y, m, d] = eventDate.split("-").map(Number);
  const dayBefore = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  const todayDay = today.toLocaleDateString("en-CA", { timeZone: "Africa/Maputo" });
  return dayBefore < todayDay ? (eventDate < todayDay ? eventDate : todayDay) : dayBefore;
}
