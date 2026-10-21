import type { InviteLayout } from './layouts';
import type { RsvpCardStyle, RsvpCardTheme } from './rsvp-card';
import type { NameOrder } from './couple-names';
import type { TemplateDecoration } from './templates';
import { DEMO_INVITATIONS_BY_ID, addDemoMessage, getDemoMessages, isDemoInvitationId } from './demo-invitations';
import { fillCompanionsPlaceholder } from "@/lib/companion-names";

export interface GalleryImage {
  url: string;
  caption?: string;
  /** Where the gallery's tiles crop this photo: "x% y%" (see cover-focus.ts);
   * absent = the centre. Chosen per photo in Settings > Galeria. */
  focus?: string;
}

export interface LyricLine {
  /** Playback position, in seconds, at which this line starts. */
  time: number;
  pt: string;
  en: string;
}

export interface Invitation {
  id: string;
  userId?: string;
  /** URL-safe, unique across all invitations — the first path segment of
   * every guest link (`/{slug}/{guestSlug}`). Auto-generated from `title`
   * at creation, editable afterwards in Settings > Avançado. */
  slug?: string | null;
  /** Random code in the preview link (`/{slug}/preview-{previewCode}`), so
   * it can't be guessed. Owner-only: never sent to guests. */
  previewCode?: string | null;
  title: string;
  brideName: string;
  groomName: string;
  brideImage?: string | null;
  groomImage?: string | null;
  eventDate?: string;
  location?: string;
  message?: string;
  templateId?: string;
  status: 'DRAFT' | 'PUBLISHED';
  createdAt: string;

  // New features
  showCountdown: boolean;
  showVideo: boolean;
  videoUrl?: string; // Generic video (YouTube/Vimeo)
  showGuestbook: boolean;
  showGallery?: boolean;
  galleryLayout?: 'grid' | 'carousel' | 'masonry' | 'stacked';
  galleryImages: GalleryImage[];
  showStory: boolean;
  storyTitle?: string;
  storyContent?: string;
  storyImage?: string;
  /** The story photo's focus point, "x% y%" (see cover-focus.ts); null = the centre. */
  storyFocus?: string | null;
  /** The couple photos' focus points, "x% y%" (see cover-focus.ts); null = the centre. */
  brideFocus?: string | null;
  groomFocus?: string | null;
  showProgram: boolean;
  programItems: ProgramItem[];
  musicUrl?: string;
  /** Synced lyrics (PT/EN) shown while musicUrl plays. Empty when the couple hasn't added any. */
  lyrics: LyricLine[];
  splashImage?: string;
  /** The cover photo's focus point, "x% y%" (see cover-focus.ts); null follows the default. */
  splashFocus?: string | null;
  /** Show the cover photo sharp, full-screen, between the cover and the invitation (see cover-focus.ts' revealsCoverPhoto). Off by default. */
  splashReveal?: boolean;
  showSeating: boolean;
  seatingRevealDate?: string;
  /** Optional extra text shown after the "a sua mesa será revelada no dia…" message, before seatingRevealDate. */
  seatingRevealNote?: string;
  showRegistry: boolean;
  /** Before this date guests see an "em breve" message instead of the registry's accounts/items. */
  registryRevealDate?: string;
  /** Optional extra text shown under the registry's "em breve" message, before registryRevealDate. */
  registryRevealNote?: string;
  registryItems: RegistryItem[];
  registryAccounts: RegistryAccount[];
  
  // Advanced Styles Overrides
  customColors?: {
    primary?: string;
    secondary?: string;
    bg?: string;
    card?: string;
    text?: string;
    muted?: string;
  };
  photoShape?: 'arch' | 'diamond' | 'circle' | 'square' | 'polaroid' | 'squircle' | 'heart' | 'original';
  /** 'centered' is the legacy DB default and means "use the template's
   * layout"; see resolveLayout() in src/lib/layouts.ts. */
  layout?: 'centered' | InviteLayout;
  borderStyle?: 'none' | 'thin' | 'ornate';
  programAlignment?: 'left' | 'center' | 'right';
  requireMessageModeration?: boolean;
  specialEffect?: 'petals' | 'confetti' | 'none';
  /** Corner flowers (src/components/invite/FloralCorners.tsx); unset = the template's. */
  decoration?: TemplateDecoration | null;
  /** "calendar": a month calendar with the day circled and a countdown; unset = the plain date line. */
  dateStyle?: 'text' | 'calendar' | null;
  /** "timeline": the program as a timeline with an icon per moment; unset = the centred list. */
  programStyle?: 'list' | 'timeline' | null;
  /** Optional verse or quote under the date, and its reference. */
  verseText?: string | null;
  verseRef?: string | null;
  /** Optional note from the couple, signed with their names, before the footer. */
  coupleNote?: string | null;
  /** Draw the guest's table from above in the "A Minha Mesa" modal. */
  showSeatMap?: boolean;
  /** WhatsApp messages to guests carry their image invite by default. */
  sendInviteImage?: boolean;
  /** The image invite's look: "card" (unset, like the confirmation card) or "seal" (arched panel with the wax seal). */
  inviteImageStyle?: 'card' | 'seal' | null;
  showSplash?: boolean;
  splashStyle?: 'envelope' | 'clean' | 'hero' | 'gatefold' | 'seal';
  showParents?: boolean;
  /** Who's named first in "A & B" — see src/lib/couple-names.ts. Null keeps each spot's original order. */
  nameOrder?: NameOrder | null;
  /** Replaces "Casamento de A & B" as the invite's title (browser tab, WhatsApp link preview). Blank = that default. */
  shareTitle?: string | null;

  brideFather?: string;
  brideMother?: string;
  groomFather?: string;
  groomMother?: string;
  welcomeText?: string;
  eventTitle?: string;
  parentsText?: string;
  programTitle?: string;
  galleryTitle?: string;
  messagesTitle?: string;
  rsvpTitle?: string;
  seatingTitle?: string;
  registryTitle?: string;
  splashIntro?: string;
  splashButton?: string;
  coupleTitle?: string;
  coupleSubtitle?: string;
  rsvpDeadlineDate?: string;
  /** Auto-sends a WhatsApp message to the guest when they confirm/decline via the public RSVP form. Defaults to true. */
  notifyGuestOnRsvp?: boolean;
  /** The RSVP form lets a guest invited with others say fewer are coming (Guest.attendingCount). Defaults to false. */
  askAttendingCount?: boolean;
  /** The RSVP form asks a guest invited with others for their names (Guest.companionNames). Defaults to false. */
  askCompanionNames?: boolean;
  /** Personalised card sent with that WhatsApp when the guest confirms (src/lib/rsvp-card.ts): "framed" (default), "photo" or "none". */
  rsvpCardStyle?: RsvpCardStyle;
  /** That card's colours, "light" (default) or "dark" — see src/lib/rsvp-card.ts. */
  rsvpCardTheme?: RsvpCardTheme;
  /** Auto-sends a WhatsApp message with the guest's table once seatingRevealDate arrives (see POST /api/cron/table-reveal). Defaults to true. */
  notifyGuestOnTableReveal?: boolean;
  /** Auto-sends the nudgeTemplate WhatsApp to still-PENDING guests a few days before rsvpDeadlineDate (see POST /api/cron/rsvp-reminder). Defaults to false. */
  rsvpReminderEnabled?: boolean;

  /** Daily "days left" WhatsApp sent to the couple themselves, not a guest (see POST /api/cron/countdown). Defaults to false. */
  countdownReminderEnabled?: boolean;
  /** Phone numbers (local 9-digit format) to receive the daily countdown — typically the owner and their partner. */
  countdownRecipientPhones: string[];
  /** Null means "use the app default" — see DEFAULT_COUNTDOWN_TEMPLATE in src/lib/countdown-notifications.ts. */
  countdownReminderTemplate?: string | null;

  /** Post-wedding thank-you WhatsApp to guests (see POST /api/cron/thank-you). Defaults to false. */
  thankYouEnabled?: boolean;
  /** Days after eventDate the thank-you goes out (0–30). Defaults to 1. */
  thankYouDaysAfter?: number;
  /** "CONFIRMED" | "RESPONDED" | "ALL" — see src/lib/thank-you-notifications.ts. Defaults to "CONFIRMED". */
  thankYouAudience?: string;
  /** Null means "use the app default" — see DEFAULT_THANK_YOU_TEMPLATE. */
  thankYouTemplate?: string | null;

  /** The WhatsApp a guest gets on confirming/declining via the RSVP form. Null = the built-in text, see src/lib/rsvp-notifications.ts. */
  rsvpConfirmedTemplate?: string | null;
  rsvpDeclinedTemplate?: string | null;

  // Guest messaging templates ({{nome}}/{{link}} placeholders), persisted
  // server-side so they're consistent across devices/browsers. Null/undefined
  // means "use the app default" — see DEFAULT_*_TEMPLATE in
  // src/lib/guests/messageTemplates.ts.
  waTemplate?: string | null;
  nudgeTemplate?: string | null;
  infoTemplate?: string | null;

  /** "Add to calendar" event description template ({{casal}}/{{data}}/
   * {{local}}/{{convidados}}/{{programa}}/{{link}} placeholders). Null means
   * "use the app default" — see DEFAULT_CALENDAR_MESSAGE in date-utils.ts. */
  calendarMessage?: string | null;
}

export interface RegistryItem {
  id: string;
  name: string;
  price?: string;
  link?: string;
  image?: string;
}

export interface RegistryAccount {
  id: string;
  type: 'MPESA' | 'EMOLA' | 'MKESH' | 'IBAN' | 'OTHER';
  bankName?: string;
  accountHolder: string;
  accountNumber: string;
}

export interface Message {
  id: string;
  invitationId: string;
  author: string;
  content: string;
  createdAt: string;
  approved: boolean;
}

export interface ProgramItem {
  id: string;
  time: string;
  title: string;
  location: string;
  map?: string;
  /** Optional "como chegar" note, e.g. "ao lado da escola primária". */
  directions?: string;
}

export interface Guest {
  id: string;
  invitationId: string;
  name: string;
  slug?: string | null;
  phone?: string;
  count: number;
  status: 'PENDING' | 'CONFIRMED' | 'DECLINED';
  tableId?: string | null;
  /** Which of the invitation's guest groups this guest belongs to. Null/undefined = no group. */
  groupId?: string | null;
  createdAt?: string;
  openedCount?: number;
  /** When the guest last opened their link (ISO), owner-only. */
  lastOpenedAt?: string | null;
  message?: string | null;
  /** How many of `count` are coming, when the guest (or owner) said fewer; null/undefined = all. See src/lib/guests/attending.ts. */
  attendingCount?: number | null;
  /** The others in their party, named by the guest on the RSVP form: a JSON
   * array, read with parseCompanionNames() (src/lib/companion-names.ts). */
  companionNames?: string | null;
  /** Outcome of the most recent message attempt to this guest (server-derived
   * from SentMessage — never client-only state). Null/undefined = never contacted. */
  lastMessageStatus?: 'SENT' | 'FAILED' | null;
  lastMessageChannel?: 'WHATSAPP' | 'MANUAL' | null;
  lastMessageAt?: string | null;
  /** When the guest last confirmed/declined on their own invite (never set by owner edits). */
  respondedAt?: string | null;
  /** When the automatic RSVP reminder (POST /api/cron/rsvp-reminder) WhatsApped this guest. Null = never. */
  rsvpReminderNotifiedAt?: string | null;
  /** When the automatic post-wedding thank-you (POST /api/cron/thank-you) WhatsApped this guest. Null = never. */
  thankYouNotifiedAt?: string | null;
}

export interface SentMessage {
  id: string;
  guestId: string;
  guest?: {
    name: string;
    phone: string | null;
  };
  invitationId: string;
  channel: 'WHATSAPP' | 'MANUAL';
  recipient: string;
  message: string;
  status: 'SENT' | 'FAILED';
  messageId?: string;
  createdAt: string;
}

export interface Table {
  id: string;
  invitationId: string;
  name: string;
  capacity: number;
  /** People already seated at this table (non-declined guests' party sizes).
   * Only GET /api/tables fills it, for the guest's seat map — a count, never names. */
  seated?: number;
}

/** An owner-defined group of guests ("Família da Noiva", "Amigos", ...) — see src/lib/guests/groups.ts. */
export interface GuestGroup {
  id: string;
  invitationId: string;
  name: string;
}

export interface InviteColors {
  primary: string;
  secondary: string;
  bg: string;
  card: string;
  text: string;
  muted: string;
}

export interface InviteFonts {
  heading: string;
  body: string;
}

// ── Invitations ──────────────────────────────────────────────────────────────

/** People counts (sum of Guest.count) for one invitation, as the list endpoint returns them. */
export interface InvitationGuestStats {
  total: number;
  confirmed: number;
  pending: number;
}

/** An invitation as GET /api/invitations lists it: read-only, never saved back. */
export type InvitationListItem = Invitation & { guestStats?: InvitationGuestStats };

export async function getInvitations(): Promise<InvitationListItem[]> {
  try {
    const res = await fetch("/api/invitations");
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function getInvitation(id: string): Promise<Invitation | null> {
  if (isDemoInvitationId(id)) return DEMO_INVITATIONS_BY_ID[id] || null;
  try {
    const res = await fetch(`/api/invitations/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function saveInvitation(inv: Invitation): Promise<Invitation | null> {
  try {
    const res = await fetch(`/api/invitations/${inv.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inv)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function deleteInvitation(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/invitations/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

export async function createInvitation(data: Partial<Invitation>): Promise<Invitation | null> {
  const payload = {
    title: `${data.groomName || 'Noivo'} & ${data.brideName || 'Noiva'}`,
    brideName: 'Noiva',
    groomName: 'Noivo',
    brideFather: '',
    brideMother: '',
    groomFather: '',
    groomMother: '',
    brideImage: 'https://images.unsplash.com/photo-1549417229-aa67d3263c09?q=80&w=2070',
    groomImage: 'https://images.unsplash.com/photo-1550005814-239401968846?q=80&w=2070',
    status: 'DRAFT',
    templateId: 'vitana',
    registryItems: [],
    registryAccounts: [],
    showCountdown: true,
    showGuestbook: true,
    showGallery: true,
    galleryImages: [
      { url: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1974" },
      { url: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070" },
      { url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2069" }
    ],
    showStory: true,
    storyTitle: 'Nossa História',
    storyContent: 'Tudo começou com um olhar, um sorriso e a certeza de que tínhamos encontrado algo especial.',
    storyImage: 'https://images.unsplash.com/photo-1519225495810-75123329584b?q=80&w=1974',
    showProgram: true,
    programItems: [
      { id: '1', time: '14:00', title: 'Cerimónia Religiosa', location: 'Catedral de Maputo', map: 'https://maps.app.goo.gl/atedralMaputo' },
      { id: '2', time: '16:00', title: 'Copo de Água', location: 'Salão Nobre', map: 'https://maps.app.goo.gl/salaoNobre' }
    ],
    showRegistry: false,
    // No default music URL — couples should upload their own
    splashImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070',
    showSplash: true,
    splashStyle: 'envelope',
    showSeating: false,
    // Video is off by default — couples enable it explicitly
    showVideo: false,
    videoUrl: undefined,
    coupleTitle: 'Dois Caminhos, Um Destino',
    coupleSubtitle: 'Onde o amor se une para sempre',
    ...data,
  };

  try {
    const res = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erro ao criar convite: HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error("createInvitation failed:", error);
    throw error;
  }
}

export interface CloneInvitationOptions {
  title?: string;
  /** Copies the guest list over too (reset to PENDING, no personal messages
   * carried over) — off by default since a cloned invitation (e.g. a second
   * day of the same wedding) usually has a different guest list. */
  includeGuests?: boolean;
  /** Copies seating tables over too. Guests are only seated at a cloned
   * table when both this and `includeGuests` are set. */
  includeTables?: boolean;
}

export async function cloneInvitation(id: string, options: CloneInvitationOptions = {}): Promise<Invitation | null> {
  try {
    const res = await fetch(`/api/invitations/${id}/clone`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erro ao duplicar convite: HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error("cloneInvitation failed:", error);
    throw error;
  }
}

/** Creates a new, real invitation seeded from a public demo (a key of
 * DEMO_INVITATIONS, e.g. "demo-onyx") — see POST /api/invitations/from-demo/[slug]. */
export async function cloneDemoInvitation(demoSlug: string): Promise<Invitation | null> {
  try {
    const res = await fetch(`/api/invitations/from-demo/${demoSlug}`, {
      method: "POST",
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erro ao criar convite a partir do modelo: HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error("cloneDemoInvitation failed:", error);
    throw error;
  }
}

// ── Guests ───────────────────────────────────────────────────────────────────

export async function getGuests(invitationId: string): Promise<Guest[]> {
  if (isDemoInvitationId(invitationId)) {
    return [
      { id: 'g1', invitationId, name: 'Ana Silva', count: 2, status: 'CONFIRMED', tableId: 'table-family' },
      { id: 'g2', invitationId, name: 'João Santos', count: 1, status: 'PENDING', tableId: 'table-family' }
    ];
  }
  try {
    const res = await fetch(`/api/guests?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function saveGuest(guest: Guest): Promise<Guest | null> {
  const isUpdate = !!guest.id;
  try {
    const url = isUpdate ? `/api/guests/${guest.id}` : "/api/guests";
    const res = await fetch(url, {
      method: isUpdate ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(guest)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erro ao salvar convidado (status ${res.status})`);
    }
    return await res.json();
  } catch (err) {
    throw err;
  }
}

export async function deleteGuest(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/guests/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

// ── Messages ─────────────────────────────────────────────────────────────────

export async function getMessages(invitationId: string): Promise<Message[]> {
  if (isDemoInvitationId(invitationId)) return getDemoMessages(invitationId);
  try {
    const res = await fetch(`/api/messages?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function addMessage(data: Omit<Message, 'id' | 'createdAt' | 'approved'> & { guestId?: string }): Promise<Message | null> {
  if (isDemoInvitationId(data.invitationId)) return addDemoMessage(data.invitationId, data.author, data.content);
  try {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function deleteMessage(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/messages/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

/** Approves the given waiting messages (all waiting ones without ids) in one request. Returns how many; throws on failure. */
export async function approveMessages(invitationId: string, messageIds?: string[]): Promise<number> {
  const res = await fetch("/api/messages/approve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ invitationId, messageIds }),
  });
  if (!res.ok) throw new Error("Não foi possível aprovar as mensagens. Tente novamente.");
  const { updated } = await res.json();
  return updated;
}

export async function updateMessage(id: string, data: Partial<Message>): Promise<Message | null> {
  try {
    const res = await fetch(`/api/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

// ── Tables ───────────────────────────────────────────────────────────────────

export async function getTables(invitationId: string): Promise<Table[]> {
  if (isDemoInvitationId(invitationId)) {
    return [{ id: 'table-family', invitationId, name: 'Família & Amigos', capacity: 10, seated: 7 }];
  }
  try {
    const res = await fetch(`/api/tables?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function saveTable(table: Table): Promise<Table | null> {
  const isUpdate = !!table.id;
  try {
    const url = isUpdate ? `/api/tables/${table.id}` : "/api/tables";
    const res = await fetch(url, {
      method: isUpdate ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(table)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function deleteTable(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/tables/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}



// ── Guest groups ─────────────────────────────────────────────────────────────

export async function getGuestGroups(invitationId: string): Promise<GuestGroup[]> {
  if (isDemoInvitationId(invitationId)) return [];
  try {
    const res = await fetch(`/api/groups?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

async function groupRequest<T>(url: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Erro ao guardar grupo (status ${res.status})`);
  }
  return await res.json();
}

/** Throws with the server's message (e.g. a duplicate name) on failure. */
export function createGuestGroup(invitationId: string, name: string): Promise<GuestGroup> {
  return groupRequest("/api/groups", "POST", { invitationId, name });
}

/** Throws with the server's message (e.g. a duplicate name) on failure. */
export function renameGuestGroup(id: string, name: string): Promise<GuestGroup> {
  return groupRequest(`/api/groups/${id}`, "PUT", { name });
}

/** Deletes the group; its guests stay, ungrouped. */
export async function deleteGuestGroup(id: string): Promise<void> {
  await groupRequest(`/api/groups/${id}`, "DELETE");
}

/** Puts every guest in `guestIds` into `groupId` (null = no group). Returns how many were updated. */
export async function assignGuestGroup(invitationId: string, guestIds: string[], groupId: string | null): Promise<number> {
  const { updated } = await groupRequest<{ updated: number }>("/api/groups/assign", "POST", { invitationId, guestIds, groupId });
  return updated;
}

export type GuestBatchAction =
  | { action: "status"; status: "PENDING" | "CONFIRMED" | "DECLINED" }
  | { action: "table"; tableId: string | null }
  | { action: "delete" };

/** Applies one change to many guests in a single request. Returns how many changed; throws on failure. */
export async function batchUpdateGuests(invitationId: string, guestIds: string[], change: GuestBatchAction): Promise<number> {
  const res = await fetch("/api/guests/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ invitationId, guestIds, ...change }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Não foi possível atualizar os convidados. Tente novamente.");
  }
  const { updated } = await res.json();
  return updated;
}

// ── Outbound logs ─────────────────────────────────────────────────────────────

export async function getSentMessages(invitationId: string): Promise<SentMessage[]> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/sent-messages`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

/** A reply to a guest's RSVP waiting for WhatsApp to be back (src/lib/rsvp-reply-queue.ts). */
export interface QueuedRsvpReply {
  id: string;
  guestId: string;
  guestName: string;
  status: "CONFIRMED" | "DECLINED";
  createdAt: string;
}

export async function getQueuedRsvpReplies(invitationId: string): Promise<QueuedRsvpReply[]> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/rsvp-replies`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

/** Starts sending the waiting replies now; false if WhatsApp is still down. */
export async function sendQueuedRsvpReplies(invitationId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/rsvp-replies`, { method: "POST" });
    return res.ok;
  } catch {
    return false;
  }
}

/** Resends one guest the reply to their answer, or says why it couldn't. */
export async function resendRsvpReply(guestId: string): Promise<{ outcome: "sent" | "failed" | "queued" } | { error: string }> {
  try {
    const res = await fetch(`/api/guests/${guestId}/rsvp-reply`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    return res.ok ? { outcome: body.outcome } : { error: body.error || "Não foi possível reenviar a confirmação." };
  } catch {
    return { error: "Não foi possível reenviar a confirmação." };
  }
}

/** Queues the reply to each guest's answer again, to go out with pauses between them. */
export async function resendRsvpReplies(invitationId: string, guestIds: string[]): Promise<{ queued: number; sending: boolean } | { error: string }> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/rsvp-replies/resend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestIds }),
    });
    const body = await res.json().catch(() => ({}));
    return res.ok ? { queued: body.queued, sending: body.sending } : { error: body.error || "Não foi possível reenviar as confirmações." };
  } catch {
    return { error: "Não foi possível reenviar as confirmações." };
  }
}

/** `companionNames`: the guest's (Guest.companionNames), for {{acompanhantes}}. */
export function getMessagePreview(template: string, name: string, guestSlug: string, origin: string, eventSlug: string, coupleNames: string = "", companionNames: string | null = null): string {
  const url = `${origin}/${eventSlug}/${guestSlug}`;
  const filled = template.replace(/\{\{nome\}\}/g, name).replace(/\{\{link\}\}/g, url).replace(/\{\{casal\}\}/g, coupleNames);
  return fillCompanionsPlaceholder(filled, companionNames);
}

/** Sends (WhatsApp) or records (MANUAL) a message to a guest. `withImage`
 * attaches the guest's image invite to a WhatsApp message (src/lib/invite-image.ts). */
/**
 * Waits out the server's "WhatsApp is busy" (429: other sends to guests are
 * ahead in the shared line, src/lib/whatsapp-lane.ts); resolves false to
 * stop trying. Nothing was sent, so trying again can't send twice.
 */
export type OnWhatsAppBusy = (retryAfterMs: number) => Promise<boolean>;

const waitBusy: OnWhatsAppBusy = (ms) => new Promise((resolve) => setTimeout(() => resolve(true), ms));

/** Enough for the line to clear even behind a long break, without retrying forever. */
const MAX_BUSY_RETRIES = 10;

export async function logSentMessage(guestId: string, channel: 'WHATSAPP' | 'MANUAL', message: string, withImage = false, onBusy: OnWhatsAppBusy = waitBusy): Promise<boolean> {
  try {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`/api/guests/${guestId}/notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, message, withImage })
      });
      if (res.status !== 429 || attempt >= MAX_BUSY_RETRIES) return res.ok;
      const { retryAfterMs } = await res.json().catch(() => ({}));
      if (!(await onBusy(typeof retryAfterMs === "number" && retryAfterMs > 0 ? retryAfterMs : 30_000))) return false;
    }
  } catch {
    return false;
  }
}


