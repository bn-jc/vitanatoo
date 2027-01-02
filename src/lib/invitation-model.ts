/**
 * The shapes the client-side data API (src/lib/invitations.ts) sends and
 * receives. Import them from "@/lib/invitations", which re-exports them.
 */
import type { InviteLayout } from './layouts';
import type { OpenTheme } from './invite-options';
import type { RsvpCardStyle, RsvpCardTheme } from './rsvp-card';
import type { NameOrder } from './couple-names';
import type { TemplateDecoration } from './templates';
import type { InvitationType, HonoreePronoun, HonoreeRelation } from './invitation-types';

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
  /** The owner's handle on the shared app (set by the server, read-only): links are /{handle}/{event}/{guest}. */
  ownerHandle?: string | null;
  /** Random code in the preview link (`/{slug}/preview-{previewCode}`), so
   * it can't be guessed. Owner-only: never sent to guests. */
  previewCode?: string | null;
  /** Its plan on the shared app, read-only: given by us from /admin
   * (src/lib/plan-limits.ts). Owner-only, like the code above. */
  planId?: string | null;
  planGrantedAt?: string | null;
  extraGuests?: number;
  extraDateOfId?: string | null;
  /** From before the free plan: keeps its tables, 6 months and editable names. */
  oldTerms?: boolean;
  /** First published; its names are fixed from then on (src/lib/event-locks.ts). */
  publishedAt?: string | null;
  deletionWarnedAt?: string | null;
  title: string;
  /** What's celebrated: "wedding" (unset on invitations made before types
   * existed) or "birthday" — see src/lib/invitation-types.ts. */
  type?: InvitationType | null;
  /** Birthday only: who it's for, "ela"/"ele", the age being celebrated and
   * who invites ("Os pais da Ayla"). Empty on a wedding. */
  honoreeName?: string | null;
  honoreePronoun?: HonoreePronoun | null;
  honoreeAge?: number | null;
  hostsLine?: string | null;
  honoreeRelation?: HonoreeRelation | null;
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
  galleryLayout?: 'grid' | 'carousel' | 'masonry' | 'stacked' | 'plates' | 'string' | 'panels' | 'stickers' | 'booth' | 'fieldnotes' | 'patchwork' | 'sleeves';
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
  /** The theme it opens in (the guest can still switch); "device" follows their phone. Unset = the template's way, as before the setting existed. */
  openTheme?: OpenTheme | null;
  /** Bigger small print and tap targets, a two-column mosaic on phones, and top buttons that step aside while scrolling down (.invite-easy). New invitations start with it; off on older ones. */
  easyReading?: boolean;
  /** The classic layout's first screen also shows the couple's names, date and place. Off by default. */
  openingNames?: boolean;
  /** The classic and card layouts' first screen is only as tall as its text, so the photos follow straight on. New invitations start with it; off on older ones. */
  compactOpening?: boolean;
  /** The gift list comes before the Felicitações, as one list instead of a card for each gift (GiftListing). New invitations start with it; off on older ones. */
  giftsFirst?: boolean;
  /** The regal arch frame (cover and opening screen) all in the main colour, gold on gold, without the second colour (RegalPortrait). Off by default. */
  regalGoldFrame?: boolean;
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
  /** The shop holding the gift list, named in the gift-list WhatsApp ("Lista de presentes" in the Messages tab). */
  registryStore?: string;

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
  /** The mural also shows the messages of the owner's other invitations with this on (src/lib/guestbook-sharing.ts). Defaults to false. */
  shareGuestbook?: boolean;
  specialEffect?: 'petals' | 'confetti' | 'balloons' | 'none';
  /** Corner flowers (src/components/invite/FloralCorners.tsx); unset = the template's. */
  decoration?: TemplateDecoration | null;
  /** "calendar": a month calendar with the day circled and a countdown; unset = the plain date line. */
  dateStyle?: 'text' | 'calendar' | null;
  /** "timeline": the program as a timeline with an icon per moment; unset = the centred list. */
  programStyle?: 'list' | 'timeline' | null;
  /** Optional verse or quote under the date, and its reference. */
  verseText?: string | null;
  verseRef?: string | null;
  /** Optional note under the moments of the programme. */
  programNote?: string | null;
  /** Optional dress code, shown after the programme (e.g. "Smart Casual"). */
  dressCode?: string | null;
  /** Optional note from the couple, signed with their names, before the footer. */
  coupleNote?: string | null;
  /** Optional photo at the very end of the invitation (e.g. a family photo), its focus point and the words under it. */
  closingImage?: string | null;
  closingFocus?: string | null;
  closingText?: string | null;
  /** Optional sign-off under it, in handwriting, e.g. "Com amor, Família Matlombe". */
  closingSignature?: string | null;
  /** Where that section goes: unset = the very end, "messages" = just above the mural. */
  closingPlacement?: "end" | "messages" | null;
  /** Draw the guest's table from above in the "A Minha Mesa" modal. */
  showSeatMap?: boolean;
  /** The image invite's look: "card" (unset, like the confirmation card) or "seal" (arched panel with the wax seal). */
  inviteImageStyle?: 'card' | 'seal' | null;
  showSplash?: boolean;
  splashStyle?: 'envelope' | 'clean' | 'hero' | 'gatefold' | 'seal' | 'regal' | 'knot' | 'candle' | 'slash' | 'penalty' | 'bow' | 'binoculars' | 'wrap' | 'record';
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
  /** Auto-sends the confirmation/refusal WhatsApp template when the guest answers (RSVP form or the invitation's buttons). Defaults to true. */
  notifyGuestOnRsvp?: boolean;
  /** The RSVP form lets a guest invited with others say fewer are coming (Guest.attendingCount). Defaults to false. */
  askAttendingCount?: boolean;
  /** The RSVP form asks a guest invited with others for their names (Guest.companionNames). Defaults to false. */
  askCompanionNames?: boolean;
  /** The RSVP form shows the note that the invitation isn't extensible to children beyond the people invited. Defaults to true. */
  showChildrenNote?: boolean;
  /** The personalised confirmation card (src/lib/rsvp-card.ts): "framed" (default), "photo" or "none". */
  rsvpCardStyle?: RsvpCardStyle;
  /** That card's colours, "light" (default) or "dark" — see src/lib/rsvp-card.ts. */
  rsvpCardTheme?: RsvpCardTheme;
  /** Auto-sends a WhatsApp message with the guest's table once seatingRevealDate arrives (see POST /api/cron/table-reveal). Defaults to true. */
  notifyGuestOnTableReveal?: boolean;
  /** Auto-sends the reminder template WhatsApp to still-PENDING guests a few days before rsvpDeadlineDate (see POST /api/cron/rsvp-reminder). Defaults to false. */
  rsvpReminderEnabled?: boolean;

  /** Post-wedding thank-you WhatsApp to guests who confirmed (see POST /api/cron/thank-you). Defaults to false. */
  thankYouEnabled?: boolean;
  /** Days after eventDate the thank-you goes out (0–30). Defaults to 1. */
  thankYouDaysAfter?: number;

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
  /** The invitation it was written on: only on a shared mural, and only for the owner. */
  invitationTitle?: string;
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
  /** Another number for the same invitation: messages go to both (src/lib/guest-phones.ts). */
  secondPhone?: string | null;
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
  /** Which numbers that message didn't reach (with two, it may have reached the other). */
  lastMessageFailedPhones?: string[];
  lastMessageChannel?: 'WHATSAPP' | 'MANUAL' | null;
  lastMessageAt?: string | null;
  /** Whether any message to them ever went out, also when the last one failed (server-derived too). */
  everReached?: boolean;
  /** When the guest last confirmed/declined on their own invite (never set by owner edits). */
  respondedAt?: string | null;
  /** When the automatic RSVP reminder (POST /api/cron/rsvp-reminder) WhatsApped this guest. Null = never. */
  rsvpReminderNotifiedAt?: string | null;
  /** When the automatic post-wedding thank-you (POST /api/cron/thank-you) WhatsApped this guest. Null = never. */
  thankYouNotifiedAt?: string | null;
  /** When the gift-list WhatsApp (vitana_lista_presentes) last went to this guest. Null = never. */
  registryNotifiedAt?: string | null;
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
  /** The team's own colour, as picked (only templates with `colors.team`): for filled areas, never for text on the page. */
  team?: string;
  primary: string;
  secondary: string;
  bg: string;
  card: string;
  text: string;
  muted: string;
  accent?: string;
  /** Text on the primary colour (its buttons); white when a template doesn't say. */
  onPrimary?: string;
  /** Text on the primary colour where every older template has white (the clean cover's button, the timeline's last dot). Unset = white. */
  onFill?: string;
  /** The cover's background; the neutral near-black or cream when a template doesn't say. */
  splash?: string;
  /** The bottom navigation bar's background. Unset = the neutral near-black (dark) or white (light) every older template has. */
  nav?: string;
  /** A form field's resting label. Unset = the muted colour at 60%. */
  label?: string;
  /** Hairlines such as the guestbook's counter ring. Unset = 8% black. */
  track?: string;
  /** A disabled button's background, with the text colour on it. Unset = the primary colour at 25% with the button's own text. */
  disabled?: string;
  /** The birthday age's gradient ("Faz 5 anos"). Unset = the polished gold every template shares. */
  ageGold?: string;
}

export interface InviteFonts {
  heading: string;
  body: string;
}

/** People counts (sum of Guest.count) for one invitation, as the list endpoint returns them. */
export interface InvitationGuestStats {
  total: number;
  confirmed: number;
  pending: number;
}

/** An invitation as GET /api/invitations lists it: read-only, never saved back. */
export type InvitationListItem = Invitation & { guestStats?: InvitationGuestStats };

export interface CloneInvitationOptions {
  title?: string;
  /** Another day of the same event, on `eventDate` (YYYY-MM-DD), not a copy for another one. */
  extraDate?: boolean;
  eventDate?: string;
  /** Copies the guest list over too (reset to PENDING, no personal messages
   * carried over) — off by default since a cloned invitation (e.g. a second
   * day of the same wedding) usually has a different guest list. */
  includeGuests?: boolean;
  /** Copies seating tables over too. Guests are only seated at a cloned
   * table when both this and `includeGuests` are set. */
  includeTables?: boolean;
}

export type GuestBatchAction =
  | { action: "status"; status: "PENDING" | "CONFIRMED" | "DECLINED" }
  | { action: "table"; tableId: string | null }
  | { action: "delete" };

/** A reply to a guest's RSVP waiting for WhatsApp to be back (src/lib/rsvp-reply-queue.ts). */
export interface QueuedRsvpReply {
  id: string;
  guestId: string;
  guestName: string;
  status: "CONFIRMED" | "DECLINED";
  createdAt: string;
}
