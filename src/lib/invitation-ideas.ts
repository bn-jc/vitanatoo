/**
 * Everything an invitation can have, so the owner finds it without searching
 * Settings: the dashboard's "Dê mais vida ao convite" (IdeasCard) suggests one
 * that suits this event right now (src/lib/idea-timing.ts says when), and
 * lists the rest on request. A new
 * feature an owner can turn on goes here too.
 */
import { DEFAULT_STORY } from "@/lib/default-words";
import { DEMO_ART } from "@/lib/demo-invitations";
import { peopleComing } from "@/lib/guests/attending";
import { getGuestMessageBucket } from "@/lib/guests/messageTemplates";
import { birthdayRsvpDeadline, invitationType, invitesThemselves, isBirthday, ofHonoree, type InvitationType } from "@/lib/invitation-types";
import type { Guest, Invitation } from "@/lib/invitations";
import type { InstanceMode } from "@/lib/instance-mode";
import { hasPaidTools, isFreeEvent } from "@/lib/plans";
import { isPlaceholderImage } from "@/lib/placeholder-photos";
import { parentRows } from "@/lib/parents";
import { formatRsvpDeadline, getRsvpDeadline } from "@/lib/rsvp-deadline";
import { templateStart } from "@/lib/template-setup";
import { getTemplate } from "@/lib/templates";

export const IDEA_GROUPS = ["No convite", "Confirmar presença", "Convidados", "Depois da festa"] as const;

export type IdeaId =
  | "opening" | "colours" | "deadline"
  | "cover-photo" | "couple-photos" | "hosts" | "music" | "balloons" | "petals" | "story" | "gallery" | "registry" | "program-note" | "dress-code"
  | "couple-note" | "video" | "verse" | "parents" | "closing-photo" | "mural"
  | "rsvp" | "attending-count" | "companion-names" | "rsvp-reply" | "rsvp-reminder"
  | "whatsapp" | "tables" | "invite-image"
  | "thank-you" | "keepsake";

export interface Idea {
  id: IdeaId;
  group: typeof IDEA_GROUPS[number];
  title: string;
  /** What the guests, or the owner, get from it. One sentence. */
  text: string;
  /** Already on this invitation. */
  on: boolean;
  /** Part of the paid plans, and this event is on the free one. */
  locked: boolean;
  /** Where it's set up. */
  href: string;
  /** Turned on with one tap, there and then: only what needs nothing typed and sends nobody a message. */
  turnOn?: Partial<Invitation>;
  /** Suggested on the card now: the higher first. Unset = only in the full list. */
  priority?: number;
  /** Something the template already chose for them, worth knowing it can be changed: suggested although it's on. */
  tip?: boolean;
}

/** How this invitation opens, to follow "abre …"; null when it has no cover. */
export function openingWords(inv: Pick<Invitation, "showSplash" | "splashStyle">): string | null {
  if (inv.showSplash === false) return null;
  switch (inv.splashStyle) {
    case "gatefold": return "com duas portas que se afastam";
    case "seal": return "com um selo de cera para quebrar";
    case "hero": return "com uma capa a ecrã inteiro";
    case "regal": return "com uma coroa e a foto em arco";
    case "knot": return "com um fio que se ata num coração";
    case "candle": return "com velas para soprar";
    case "slash": return "com uma capa de mangá que se corta ao meio";
    case "binoculars": return "com uns binóculos para espreitar";
    case "wrap": return "com duas capulanas para desdobrar";
    case "record": return "com um disco para pôr a tocar";
    case "bow": return "com o laço de uma caixa para puxar";
    case "penalty": return "com um penálti para marcar";
    case "clean": return "com uma capa simples e um botão";
    default: return "com um envelope";
  }
}

/** How many confirmed people make tables worth thinking about. */
const ENOUGH_FOR_TABLES = 10;

/** Whether the story is their own words, not the ones every invitation or its template starts with. */
function hasOwnStory(inv: Invitation): boolean {
  const story = inv.storyContent?.trim();
  return !!inv.showStory && !!story && story !== DEFAULT_STORY.trim() && story !== getTemplate(inv.templateId || "onyx").starter?.words?.storyContent?.trim();
}

/** Every idea for this invitation, in the order the full list shows them. */
export function invitationIdeas(inv: Invitation, guests: Guest[], mode: InstanceMode, now: Date = new Date()): Idea[] {
  const birthday = isBirthday(inv);
  const child = birthday && !!inv.honoreeAge && inv.honoreeAge < 13;
  const noSending = isFreeEvent(mode, inv);
  const noTools = !hasPaidTools(mode, inv);
  const section = (id: string) => `/dashboard/${inv.id}/settings/sections#${id}`;
  const look = (id: string) => `/dashboard/${inv.id}/settings/media#${id}`;

  const eventDay = inv.eventDate?.split("T")[0];
  const over = !!eventDay && now.toISOString().slice(0, 10) > eventDay;
  const inGroups = guests.some((g) => g.count > 1);
  const confirmed = guests.filter((g) => g.status === "CONFIRMED").reduce((sum, g) => sum + peopleComing(g), 0);
  const waiting = guests.some((g) => g.status === "PENDING" && getGuestMessageBucket(g) !== "NOT_SENT");
  // Once the day has passed, only what's for after it is worth suggesting.
  const before = (priority: number | false | undefined) => (over || !priority ? undefined : priority);

  const opening = openingWords(inv);
  const templateOpening = (inv.splashStyle || "envelope") === (templateStart(inv.templateId || "onyx").splashStyle || "envelope");
  const deadline = getRsvpDeadline(inv);
  const ownDeadline = !deadline || !(deadline.isDefault || (birthday && eventDay && inv.rsvpDeadlineDate?.split("T")[0] === birthdayRsvpDeadline(eventDay)?.split("T")[0]));

  const ideas: (Idea | false)[] = [
    { id: "opening", group: "No convite", title: "Abertura do convite", text: opening ? `Abre ${opening}, como no modelo. Há outras aberturas em Editar, Capa & Aspeto.` : "Uma capa para os convidados abrirem, em Editar, Capa & Aspeto.", on: !!opening, locked: false, href: look("cover"), tip: templateOpening, priority: before(templateOpening && 49) },
    { id: "colours", group: "No convite", title: "Cores", text: "São as do modelo. Pode escolher as suas em Editar, Capa & Aspeto.", on: true, locked: false, href: look("colors"), tip: true, priority: before(!Object.values(inv.customColors ?? {}).some(Boolean) && 25) },
    { id: "cover-photo", group: "No convite", title: "Foto de capa", text: "A primeira coisa que os convidados veem ao abrir.", on: !!inv.splashImage && !inv.splashImage.startsWith(`${DEMO_ART}/`), locked: false, href: look("cover"), priority: before(60) },
    !birthday && { id: "couple-photos", group: "No convite", title: "Fotos dos noivos", text: "Uma foto de cada um, em vez da inicial do nome.", on: !isPlaceholderImage(inv.brideImage) && !isPlaceholderImage(inv.groomImage), locked: false, href: section("couple"), priority: before(54) },
    birthday && { id: "hosts", group: "No convite", title: "Quem convida", text: "Os nomes de quem convida, no convite e nas mensagens.", on: !!inv.hostsLine?.trim() || invitesThemselves(inv), locked: false, href: `/dashboard/${inv.id}/settings#settings-hosts-line`, priority: before(57) },
    { id: "music", group: "No convite", title: "Música de fundo", text: birthday ? "A canção preferida, a tocar enquanto leem o convite." : "A vossa música, a tocar enquanto leem o convite.", on: !!inv.musicUrl && inv.musicUrl !== "none", locked: false, href: look("music"), priority: before(50) },
    birthday
      ? { id: "balloons", group: "No convite", title: "Balões a voar", text: "Sobem quando o convite abre e outra vez quando confirmam.", on: inv.specialEffect === "balloons", locked: false, href: look("style"), turnOn: { specialEffect: "balloons" }, priority: before(child ? 58 : 35) }
      : { id: "petals", group: "No convite", title: "Pétalas a cair", text: "Pétalas leves a cair enquanto leem o convite.", on: (inv.specialEffect || getTemplate(inv.templateId || "onyx").styles.specialEffect) === "petals", locked: false, href: look("style"), turnOn: { specialEffect: "petals" } },
    !birthday && { id: "story", group: "No convite", title: "A vossa história", text: "Como se conheceram, com as vossas palavras e uma foto.", on: hasOwnStory(inv), locked: false, href: section("story"), priority: before(48) },
    { id: "gallery", group: "No convite", title: "Galeria de fotos", text: "As vossas fotos preferidas, para ver em grande.", on: inv.showGallery !== false && (inv.galleryImages?.length ?? 0) > 0, locked: false, href: section("gallery"), priority: before(birthday ? 55 : 42) },
    { id: "registry", group: "No convite", title: "Lista de presentes", text: "O que gostariam de receber, ou a conta M-Pesa ou e-Mola.", on: !!inv.showRegistry, locked: false, href: section("registry"), priority: before(birthday ? 40 : 46) },
    { id: "program-note", group: "No convite", title: child ? "Aviso das brincadeiras" : "Nota no programa", text: child ? "Diga que vai haver jogos e brincadeiras." : "Um recado por baixo dos momentos do dia.", on: !!inv.programNote?.trim(), locked: false, href: section("program"), priority: before(child && 52) },
    { id: "dress-code", group: "No convite", title: "Dress code", text: "O traje que pedem aos convidados, para ninguém ter de perguntar.", on: !!inv.dressCode?.trim(), locked: false, href: section("dress-code"), priority: before(child ? undefined : 38) },
    !birthday && { id: "parents", group: "No convite", title: "Nomes dos pais", text: "Com a bênção dos pais, logo no início do convite.", on: parentRows(inv).length > 0, locked: false, href: section("parents"), priority: before(57) },
    { id: "verse", group: "No convite", title: "Versículo ou citação", text: "Umas palavras especiais por baixo da data.", on: !!inv.verseText?.trim(), locked: false, href: look("first-page") },
    { id: "video", group: "No convite", title: "Vídeo", text: "Um vídeo do YouTube ou do Vimeo dentro do convite.", on: !!inv.showVideo && !!inv.videoUrl, locked: false, href: section("video") },
    { id: "couple-note", group: "No convite", title: birthday ? "Nota pessoal" : "Nota dos noivos", text: "Uma nota escrita à mão, no fim do convite.", on: !!inv.coupleNote?.trim(), locked: false, href: section("couple-note"), priority: before(20) },
    { id: "closing-photo", group: "No convite", title: "Foto final", text: "Uma última foto, com a vossa assinatura.", on: !!inv.closingImage, locked: false, href: section("closing-photo"), priority: before(18) },
    { id: "mural", group: "No convite", title: "Mural de felicitações", text: "Os convidados deixam mensagens que todos podem ler.", on: !!inv.showGuestbook, locked: false, href: section("guestbook"), turnOn: { showGuestbook: true }, priority: before(30) },

    { id: "rsvp", group: "Confirmar presença", title: "Confirmação no convite", text: "Cada convidado responde no seu convite, e a resposta aparece aqui.", on: true, locked: false, href: section("rsvp") },
    { id: "deadline", group: "Confirmar presença", title: "Prazo para responder", text: deadline ? `Os convidados podem responder até ${formatRsvpDeadline(deadline.date)}. Pode mudar em Editar, Secções.` : "Até quando os convidados podem responder.", on: !!deadline, locked: false, href: section("rsvp"), tip: true, priority: before(!ownDeadline && 44) },
    { id: "attending-count", group: "Confirmar presença", title: "Perguntar quantos vêm", text: "Quem é convidado com outros pode dizer que vêm menos.", on: !!inv.askAttendingCount, locked: false, href: section("rsvp"), turnOn: { askAttendingCount: true }, priority: before(inGroups && 66) },
    { id: "companion-names", group: "Confirmar presença", title: "Nomes dos acompanhantes", text: "Quem confirma escreve o nome de quem vem consigo.", on: !!inv.askCompanionNames, locked: false, href: section("rsvp"), turnOn: { askCompanionNames: true }, priority: before(inGroups && 68) },
    { id: "rsvp-reply", group: "Confirmar presença", title: "Resposta por WhatsApp", text: "Quem confirma recebe logo um cartão com os detalhes.", on: !noSending && inv.notifyGuestOnRsvp !== false, locked: noSending, href: section("rsvp") },
    { id: "rsvp-reminder", group: "Confirmar presença", title: "Lembrete automático", text: "A Vitana lembra quem ainda não respondeu, antes do prazo.", on: !noSending && !!inv.rsvpReminderEnabled, locked: noSending, href: section("rsvp"), priority: before(waiting && 64) },

    { id: "whatsapp", group: "Convidados", title: "Envio pela Vitana", text: "Enviamos os convites por WhatsApp a todos de uma vez.", on: !noSending, locked: noSending, href: `/dashboard/${inv.id}/guests?section=broadcast`, priority: before(noSending && guests.length >= 5 && 45) },
    { id: "tables", group: "Convidados", title: "Mesas", text: "Sente os convidados, e cada um vê a sua mesa no convite.", on: !noTools && !!inv.showSeating, locked: noTools, href: section("seating"), priority: before(confirmed >= ENOUGH_FOR_TABLES && 62) },
    { id: "invite-image", group: "Convidados", title: "Convite para imprimir", text: "Uma imagem ou PDF com o nome de cada convidado, na ficha dele.", on: false, locked: false, href: look("invite-image") },

    { id: "thank-you", group: "Depois da festa", title: "Agradecimento", text: "Uma mensagem por WhatsApp a quem veio, no dia seguinte.", on: !noSending && !!inv.thankYouEnabled, locked: noSending, href: `/dashboard/${inv.id}/settings/advanced#thank-you`, priority: confirmed > 0 && over ? 70 : undefined },
    { id: "keepsake", group: "Depois da festa", title: "PDF de recordação", text: "O convite inteiro e as mensagens do mural, em «Exportar PDF», depois de publicado.", on: false, locked: noTools, href: `/dashboard/${inv.id}#convite`, priority: over ? 65 : undefined },
  ];
  return ideas.filter((idea): idea is Idea => !!idea);
}

/** What makes an invitation theirs, by type, in the order guests see it. */
const ESSENTIALS: Record<InvitationType, readonly IdeaId[]> = {
  wedding: ["cover-photo", "parents", "couple-photos", "story"],
  birthday: ["cover-photo", "hosts", "gallery", "balloons"],
};

/**
 * What an invitation shouldn't go out without: the card recommends these
 * together, before anything else. Empty once they're all there, and after the day.
 */
export function essentialIdeas(inv: Pick<Invitation, "type">, ideas: Idea[]): Idea[] {
  const essentials = ESSENTIALS[invitationType(inv)].map((id) => ideas.find((idea) => idea.id === id)).filter((idea) => idea !== undefined);
  return essentials.some((idea) => !idea.on && idea.priority !== undefined) ? essentials : [];
}

/** In the address when following a recommendation into the settings (EssentialsNext). */
export const FROM_IDEA = "ideia";

/** Where a recommendation is set up, remembering which one is being followed. */
export const essentialHref = (idea: Idea) => idea.href.replace("#", `?${FROM_IDEA}=${idea.id}#`);

/** What the first one still missing gives the guests, in a sentence. */
export function essentialReason(inv: Invitation, essentials: Idea[]): string {
  const missing = essentials.find((idea) => !idea.on);
  const initial = (name?: string | null) => (name ?? "").trim().charAt(0).toUpperCase();
  switch (missing?.id) {
    case "cover-photo": return isBirthday(inv) && ofHonoree(inv) ? `Com uma foto na capa, o convite fica mesmo a cara ${ofHonoree(inv)}.` : "Com uma foto na capa, os convidados veem-vos logo ao abrir.";
    case "parents": return "Os nomes dos pais ficam logo no início, com a bênção deles.";
    case "couple-photos": return `Sem as vossas fotos, os convidados veem só as iniciais ${initial(inv.groomName)} e ${initial(inv.brideName)}.`;
    default: return missing?.text ?? "";
  }
}

/** What's worth suggesting now, the most useful first: not on yet (or a tip) nor put aside, and at most one from the paid plans. */
export function suggestedIdeas(ideas: Idea[], dismissed: readonly string[]): Idea[] {
  const open = ideas
    .filter((idea) => idea.priority !== undefined && (!idea.on || idea.tip) && !dismissed.includes(idea.id))
    .sort((a, b) => b.priority! - a.priority!);
  const paid = open.find((idea) => idea.locked);
  return open.filter((idea) => !idea.locked || idea === paid);
}
