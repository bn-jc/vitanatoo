import type { InviteLayout } from './layouts';
import type { RsvpCardStyle, RsvpCardTheme } from './rsvp-card';
import type { NameOrder } from './couple-names';
import type { TemplateDecoration } from './templates';

export interface GalleryImage {
  url: string;
  caption?: string;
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
  showProgram: boolean;
  programItems: ProgramItem[];
  musicUrl?: string;
  /** Synced lyrics (PT/EN) shown while musicUrl plays. Empty when the couple hasn't added any. */
  lyrics: LyricLine[];
  splashImage?: string;
  showSeating: boolean;
  seatingRevealDate?: string;
  /** Optional extra text shown after the "a sua mesa será revelada no dia…" message, before seatingRevealDate. */
  seatingRevealNote?: string;
  showRegistry: boolean;
  /** Before this date guests see an "em breve" message instead of the registry's accounts/items. */
  registryRevealDate?: string;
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
  childrenCount?: number;
  status: 'PENDING' | 'CONFIRMED' | 'DECLINED';
  tableId?: string | null;
  /** Which of the invitation's guest groups this guest belongs to. Null/undefined = no group. */
  groupId?: string | null;
  createdAt?: string;
  openedCount?: number;
  message?: string | null;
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

/** The original/flagship demo id — kept stable since it's already linked
 * from the landing page, robots.txt, and sitemap.xml. */
export const DEMO_ID = 'demo-vitana-premium';

/** Any id/slug starting with "demo" is a fixture, never a real invitation
 * (real ones get a cuid() from Prisma, which never starts with "demo") —
 * used to keep guest messages scoped to the visitor's own browser session
 * instead of touching the database. */
export function isDemoInvitationId(id: string | null | undefined): boolean {
  return !!id && id.startsWith('demo');
}

const DEMO_GALLERY_IMAGES: GalleryImage[] = [
  { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-gallery-1.jpg" },
  { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-gallery-3.jpg" },
  { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-gallery-6.jpg" },
  { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-splash.jpg" },
  { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-bride.jpg" },
  { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-groom.jpg" }
];
const DEMO_SPLASH_IMAGE = "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-splash.jpg";
const DEMO_BRIDE_IMAGE = "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-bride.jpg";
const DEMO_GROOM_IMAGE = "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-groom.jpg";
const DEMO_MUSIC_URL = "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-music.mp3";

/** Shared by every demo: every section switched on — except Video, since
 * there's no real demo video asset to embed — so that any single demo link
 * is a full tour of the product, not just a template's colors. */
const DEMO_BASE: Partial<Invitation> = {
  welcomeText: 'Convidam-vos para o',
  eventTitle: 'Casamento',
  parentsText: 'Com a bênção de Deus e de',
  status: 'PUBLISHED',
  createdAt: '2026-05-16T12:00:00.000Z',
  showCountdown: true,
  showVideo: false,
  showGuestbook: true,
  showGallery: true,
  galleryImages: DEMO_GALLERY_IMAGES,
  showStory: true,
  storyImage: DEMO_SPLASH_IMAGE,
  showProgram: true,
  musicUrl: DEMO_MUSIC_URL,
  splashImage: DEMO_SPLASH_IMAGE,
  brideImage: DEMO_BRIDE_IMAGE,
  groomImage: DEMO_GROOM_IMAGE,
  showSeating: true,
  showRegistry: true,
  showSplash: true,
};

/**
 * Multiple demo invitations — one per template — so a visitor can see every
 * template fully populated with every section (gallery, story, program,
 * seating, registry, guestbook, countdown), not just an empty shell. Keyed
 * by the slug it's served at under `/[slug]` (see resolveInvite there);
 * "demo" is the original/canonical one, kept for backward compatibility
 * with existing links.
 */
export const DEMO_INVITATIONS: Record<string, Invitation> = {
  demo: {
    ...DEMO_BASE,
    id: DEMO_ID,
    title: 'Polana Dourada Demo: Sheila & Nélson',
    brideName: 'Sheila',
    groomName: 'Nélson',
    brideMother: 'Rosa Tembe',
    brideFather: 'Joaquim Tembe',
    groomMother: 'Alice Macamo',
    groomFather: 'Armando Macamo',
    eventDate: '2026-12-19T15:00:00.000Z',
    location: 'Fortaleza de Maputo',
    templateId: 'vitana',
    galleryLayout: 'stacked',
    storyTitle: 'A Nossa Jornada',
    storyContent: 'Conhecemo-nos na biblioteca da universidade, a disputar o último exemplar do mesmo livro. Ele deixou-me ficar com o livro; eu fiquei com o coração dele.',
    programItems: [
      { id: '1', time: '15:00', title: 'Cerimónia Religiosa', location: 'Catedral de Nossa Senhora da Conceição' },
      { id: '2', time: '17:00', title: 'Sessão de Fotos', location: 'Fortaleza de Maputo' },
      { id: '3', time: '19:00', title: 'Copo d\'Água', location: 'Salão Nobre' }
    ],
    registryItems: [
      { id: 'r1', name: 'Jogo de Copos de Cristal' },
      { id: 'r2', name: 'Máquina de Café' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Sheila Tembe', accountNumber: '842217064' },
      { id: 'a2', type: 'IBAN', bankName: 'Millennium BIM', accountHolder: 'Sheila Tembe', accountNumber: 'MZ59 0001 0000 0000 0000 0000 0' },
    ],
    specialEffect: 'petals',
    splashStyle: 'envelope',
    coupleTitle: 'Dois Caminhos, Um Destino',
    coupleSubtitle: 'Onde o amor se une para sempre',
  } as Invitation,

  "demo-mpingo": {
    ...DEMO_BASE,
    id: 'demo-mpingo',
    title: 'Mpingo Real Demo: Yolanda & Dércio',
    brideName: 'Yolanda',
    groomName: 'Dércio',
    brideMother: 'Isabel Sitoe',
    brideFather: 'Ricardo Sitoe',
    groomMother: 'Teresa Mabunda',
    groomFather: 'Vasco Mabunda',
    eventDate: '2027-02-13T18:00:00.000Z',
    location: 'Costa do Sol, Maputo',
    templateId: 'onyx',
    galleryLayout: 'masonry',
    storyTitle: 'Uma Noite Inesquecível',
    storyContent: 'Conhecemo-nos numa gala de fim de ano, entre luzes douradas e marrabenta ao vivo. Desde então, cada noite ao teu lado é a nossa favorita.',
    programItems: [
      { id: '1', time: '18:00', title: 'Cerimónia à Luz de Velas', location: 'Terraço sobre a Baía' },
      { id: '2', time: '19:30', title: 'Jantar de Gala', location: 'Salão Dourado' },
      { id: '3', time: '23:00', title: 'Baile da Meia-Noite', location: 'Pista à Beira-Mar' }
    ],
    registryItems: [
      { id: 'r1', name: 'Serviço de Jantar em Porcelana' },
      { id: 'r2', name: 'Garrafeira de Vinhos' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Yolanda Sitoe', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Yolanda Sitoe', accountNumber: '866160371' },
    ],
    specialEffect: 'none',
    splashStyle: 'hero',
    coupleTitle: 'Dois Destinos, Uma Coroa',
    coupleSubtitle: 'Onde a elegância encontra a eternidade',
  } as Invitation,

  "demo-bazaruto": {
    ...DEMO_BASE,
    id: 'demo-bazaruto',
    title: 'Bazaruto Sol Demo: Amina & Hélder',
    brideName: 'Amina',
    groomName: 'Hélder',
    brideMother: 'Fátima Guambe',
    brideFather: 'Eusébio Guambe',
    groomMother: 'Lurdes Muianga',
    groomFather: 'Carlos Muianga',
    eventDate: '2027-06-19T15:00:00.000Z',
    location: 'Ilha de Bazaruto, Inhambane',
    templateId: 'bazaruto',
    galleryLayout: 'carousel',
    storyTitle: 'Ao Sabor da Maré',
    storyContent: 'Foi numa travessia de dhow ao pôr-do-sol, entre Vilankulo e as ilhas, que percebemos: queríamos passar todos os dias assim, um ao lado do outro.',
    programItems: [
      { id: '1', time: '15:00', title: 'Cerimónia na Praia', location: 'Duna Vermelha' },
      { id: '2', time: '16:30', title: 'Cocktail ao Pôr-do-Sol', location: 'Bar da Praia' },
      { id: '3', time: '18:30', title: 'Jantar sob as Estrelas', location: 'Terraço sobre o Mar' }
    ],
    registryItems: [
      { id: 'r1', name: 'Equipamento de Snorkel para Dois' },
      { id: 'r2', name: 'Passeio de Dhow ao Pôr-do-Sol' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Amina Guambe', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Amina Guambe', accountNumber: '866160371' },
    ],
    specialEffect: 'confetti',
    splashStyle: 'gatefold',
    coupleTitle: 'Duas Marés, Um Só Oceano',
    coupleSubtitle: 'Onde o sol e o mar se encontram para sempre',
  } as Invitation,

  "demo-jacaranda": {
    ...DEMO_BASE,
    id: 'demo-jacaranda',
    title: 'Jacarandá Demo: Celeste & Paulino',
    brideName: 'Celeste',
    groomName: 'Paulino',
    brideMother: 'Graça Bila',
    brideFather: 'Manuel Bila',
    groomMother: 'Joana Massingue',
    groomFather: 'Albino Massingue',
    eventDate: '2027-10-30T14:00:00.000Z',
    location: 'Jardim dos Namorados, Maputo',
    templateId: 'sakura',
    galleryLayout: 'grid',
    storyTitle: 'Sob os Jacarandás',
    storyContent: 'Um passeio de outubro, com as avenidas de Maputo pintadas de lilás, e uma conversa que não queríamos que acabasse. Desde esse dia, escolhemos florescer juntos.',
    programItems: [
      { id: '1', time: '14:00', title: 'Cerimónia no Jardim', location: 'Alameda dos Jacarandás' },
      { id: '2', time: '16:00', title: 'Chá da Tarde', location: 'Pavilhão do Jardim' },
      { id: '3', time: '19:00', title: 'Jantar Íntimo', location: 'Sala das Flores' }
    ],
    registryItems: [
      { id: 'r1', name: 'Jogo de Chá de Porcelana' },
      { id: 'r2', name: 'Roupa de Cama de Linho' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Celeste Bila', accountNumber: '842217064' },
      { id: 'a2', type: 'MKESH', accountHolder: 'Paulino Massingue', accountNumber: '826160371' },
    ],
    specialEffect: 'petals',
    splashStyle: 'envelope',
    coupleTitle: 'Duas Pétalas, Um Só Ramo',
    coupleSubtitle: 'Onde a delicadeza se torna eternidade',
  } as Invitation,

  "demo-makonde": {
    ...DEMO_BASE,
    id: 'demo-makonde',
    title: 'Makonde Demo: Nádia & Ivan',
    brideName: 'Nádia',
    groomName: 'Ivan',
    brideMother: 'Sofia Zandamela',
    brideFather: 'Miguel Zandamela',
    groomMother: 'Ilda Nhaca',
    groomFather: 'Rui Nhaca',
    eventDate: '2027-03-06T16:00:00.000Z',
    location: 'Galeria na Baixa, Maputo',
    templateId: 'minimal',
    galleryLayout: 'grid',
    storyTitle: 'Simplesmente Nós',
    storyContent: 'Sem grandes discursos: apenas dois cafés na Baixa, uma tarde tranquila, e a certeza silenciosa de que era isto que procurávamos.',
    programItems: [
      { id: '1', time: '16:00', title: 'Cerimónia', location: 'Galeria Principal' },
      { id: '2', time: '17:00', title: 'Cocktail', location: 'Pátio Interior' },
      { id: '3', time: '18:30', title: 'Jantar', location: 'Sala Branca' }
    ],
    registryItems: [
      { id: 'r1', name: 'Máquina de Café de Especialidade' },
      { id: 'r2', name: 'Obra de Arte Moçambicana' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Nádia Zandamela', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Nádia Zandamela', accountNumber: '866160371' },
    ],
    specialEffect: 'none',
    splashStyle: 'clean',
    coupleTitle: 'Duas Linhas, Um Só Traço',
    coupleSubtitle: 'Onde o essencial é tudo o que importa',
  } as Invitation,

  "demo-gorongosa": {
    ...DEMO_BASE,
    id: 'demo-gorongosa',
    title: 'Gorongosa Demo: Lígia & Rafael',
    brideName: 'Lígia',
    groomName: 'Rafael',
    brideMother: 'Cristina Uamusse',
    brideFather: 'Duarte Uamusse',
    groomMother: 'Beatriz Manhiça',
    groomFather: 'Henrique Manhiça',
    eventDate: '2027-05-15T14:30:00.000Z',
    location: 'Jardim Tunduru, Maputo',
    templateId: 'emerald',
    galleryLayout: 'masonry',
    storyTitle: 'Entre Folhas e Flores',
    storyContent: 'Um piquenique de domingo à sombra das árvores centenárias do Tunduru marcou o início de tudo. Hoje, o jardim é testemunha do nosso "sim".',
    programItems: [
      { id: '1', time: '14:30', title: 'Cerimónia no Jardim', location: 'Coreto Histórico' },
      { id: '2', time: '16:00', title: 'Cocktail entre Árvores', location: 'Alameda Central' },
      { id: '3', time: '18:00', title: 'Copo d\'Água ao Ar Livre', location: 'Terraço do Jardim' }
    ],
    registryItems: [
      { id: 'r1', name: 'Coleção de Plantas Ornamentais' },
      { id: 'r2', name: 'Jogo de Jardinagem' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Lígia Uamusse', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Lígia Uamusse', accountNumber: '866160371' },
    ],
    specialEffect: 'petals',
    splashStyle: 'hero',
    coupleTitle: 'Duas Raízes, Um Só Jardim',
    coupleSubtitle: 'Onde o amor cresce a cada estação',
  } as Invitation,

  "demo-tofo": {
    ...DEMO_BASE,
    id: 'demo-tofo',
    title: 'Tofo Azul Demo: Yara & Edmilson',
    brideName: 'Yara',
    groomName: 'Edmilson',
    brideMother: 'Sandra Cossa',
    brideFather: 'Armando Cossa',
    groomMother: 'Patrícia Ngovene',
    groomFather: 'Bruno Ngovene',
    eventDate: '2027-07-10T14:30:00.000Z',
    location: 'Praia do Tofo, Inhambane',
    templateId: 'tofo',
    galleryLayout: 'stacked',
    storyTitle: 'Águas Profundas',
    storyContent: 'Mergulhámos juntos por acaso numa manhã de férias, entre raias-manta e tubarões-baleia, e nunca mais voltámos à superfície separados. O Tofo tornou-se o nosso lugar.',
    programItems: [
      { id: '1', time: '14:30', title: 'Cerimónia na Praia', location: 'Ponta do Tofo' },
      { id: '2', time: '16:00', title: 'Cocktail ao Pôr-do-Sol', location: 'Baía Azul' },
      { id: '3', time: '18:00', title: 'Jantar à Beira-Mar', location: 'Barraca do Tofo' }
    ],
    registryItems: [
      { id: 'r1', name: 'Curso de Mergulho para Dois' },
      { id: 'r2', name: 'Kit de Snorkel' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Yara Cossa', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Yara Cossa', accountNumber: '866160371' },
    ],
    specialEffect: 'confetti',
    splashStyle: 'gatefold',
    coupleTitle: 'Duas Correntes, Um Só Mar',
    coupleSubtitle: 'Onde a aventura encontra o para sempre',
  } as Invitation,

  "demo-capulana": {
    ...DEMO_BASE,
    id: 'demo-capulana',
    title: 'Capulana Viva Demo: Anabela & Edson',
    brideName: 'Anabela',
    groomName: 'Edson',
    brideMother: 'Lurdes Chambal',
    brideFather: 'Alberto Chambal',
    groomMother: 'Graça Macuácua',
    groomFather: 'Fernando Macuácua',
    eventDate: '2027-05-22T12:00:00.000Z',
    location: 'Matola, Maputo',
    templateId: 'capulana',
    galleryLayout: 'stacked',
    storyTitle: 'A Nossa Capulana',
    storyContent: 'Conhecemo-nos no casamento de uma prima, entre marrabenta e muita alegria. As nossas famílias já se conheciam; faltava só nós percebermos que era para sempre.',
    programItems: [
      { id: '1', time: '12:00', title: 'Cerimónia Religiosa', location: 'Igreja Paroquial da Matola' },
      { id: '2', time: '15:00', title: 'Sessão de Fotos', location: 'Jardim da Família' },
      { id: '3', time: '17:00', title: 'Copo d\'Água', location: 'Salão de Festas' }
    ],
    registryItems: [
      { id: 'r1', name: 'Conjunto de Panelas' },
      { id: 'r2', name: 'Jogo de Lençóis' },
      { id: 'r3', name: 'Contribuição para a Casa Nova' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Anabela Chambal', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Anabela Chambal', accountNumber: '866160371' },
      { id: 'a3', type: 'MKESH', accountHolder: 'Edson Macuácua', accountNumber: '826160371' },
    ],
    specialEffect: 'confetti',
    splashStyle: 'hero',
    coupleTitle: 'Duas Famílias, Um Só Pano',
    coupleSubtitle: 'Tecidos juntos pelo amor',
  } as Invitation,

  "demo-marfim": {
    ...DEMO_BASE,
    id: 'demo-marfim',
    title: 'Marfim Floral Demo: Helena & Tomás',
    brideName: 'Helena',
    groomName: 'Tomás',
    eventDate: '2027-10-09T09:00:00.000Z',
    location: 'Maputo',
    templateId: 'marfim',
    storyTitle: 'Como Tudo Começou',
    storyContent: 'Conhecemo-nos num casamento de amigos, a dividir a mesma mesa. Entre conversas e gargalhadas, percebemos que queríamos continuar a partilhar a mesa — e a vida.',
    verseText: 'Tudo crê, tudo espera, tudo suporta.',
    verseRef: '1 Cor 13:7',
    dateStyle: 'calendar',
    programStyle: 'timeline',
    coupleNote: 'Mal podemos esperar para celebrar convosco. Obrigado por fazerem parte da nossa história!',
    programItems: [
      { id: '1', time: '09:00', title: 'Cerimónia Civil', location: 'Conservatória do Registo Civil', directions: 'Na avenida principal, perto do mercado' },
      { id: '2', time: '13:00', title: 'Cerimónia Religiosa', location: 'Igreja da Paróquia', directions: 'Ao lado da escola primária' },
      { id: '3', time: '15:00', title: 'Copo d\'Água', location: 'Salão de Festas', directions: 'Entrada pela rua lateral, há estacionamento' }
    ],
    registryItems: [
      { id: 'r1', name: 'Jogo de Jantar' },
      { id: 'r2', name: 'Roupa de Cama' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Helena Sitoe', accountNumber: '842217064' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Tomás Nhantumbo', accountNumber: '866160371' },
    ],
    specialEffect: 'none',
    splashStyle: 'seal',
    splashButton: 'Quebrar o Selo',
    coupleTitle: 'Escolheram Dizer "Sim"',
    coupleSubtitle: 'Sua presença tornará este momento ainda mais especial',
  } as Invitation,
};

/**
 * Old demo URLs → the slug each one lives at now. The demos were renamed
 * (e.g. Onyx Royale → Mpingo Real) and their slugs followed; the old ones
 * permanently redirect (src/app/[eventSlug]/page.tsx) so links already
 * shared keep working. "demo-polana" is a name-matching alias for the
 * flagship "/demo", which stays canonical.
 */
export const DEMO_SLUG_REDIRECTS: Record<string, string> = {
  "demo-onyx": "demo-mpingo",
  "demo-sakura": "demo-jacaranda",
  "demo-minimal": "demo-makonde",
  "demo-emerald": "demo-gorongosa",
  "demo-polana": "demo",
};

/** The DEMO_INVITATIONS key for `slug`, following DEMO_SLUG_REDIRECTS. */
export function canonicalDemoSlug(slug: string): string {
  return Object.hasOwn(DEMO_SLUG_REDIRECTS, slug) ? DEMO_SLUG_REDIRECTS[slug] : slug;
}

/** Backward-compatible single-demo export — the original "/demo" content. */

const DEMO_INVITATIONS_BY_ID: Record<string, Invitation> = Object.fromEntries(
  Object.values(DEMO_INVITATIONS).map(inv => [inv.id, inv])
);

// ── Demo-only session persistence ──────────────────────────────────────────
// Demo invitations aren't real database rows, and we don't want a stray
// visitor's test message to look like it came from a real guest — so for
// any demo id, guestbook messages are kept in sessionStorage (this browser
// tab's session only, cleared when it closes) instead of ever reaching the
// API.

function readDemoSessionValue<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeDemoSessionValue(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full/unavailable (private browsing, etc.) — the demo still
    // works, the visitor's message just won't survive a reload.
  }
}

/** Static seed messages so a demo guestbook doesn't look empty on first
 * visit — not persisted anywhere, just always appended after the visitor's
 * own session messages. */
const DEMO_SEED_MESSAGES: Omit<Message, 'invitationId'>[] = [
  { id: 'demo-seed-1', author: 'Tia Rosita', content: 'Que casal maravilhoso! Muitas felicidades! 💍', createdAt: '2026-08-01T10:00:00.000Z', approved: true },
  { id: 'demo-seed-2', author: 'Kelvin Mabote', content: 'Mal posso esperar para celebrar convosco! 🥂', createdAt: '2026-08-03T15:30:00.000Z', approved: true },
];

function getDemoMessages(invitationId: string): Message[] {
  const own = readDemoSessionValue<Message[]>(`vitana_demo_messages_${invitationId}`, []);
  const seed = DEMO_SEED_MESSAGES.map(m => ({ ...m, invitationId }));
  return [...own, ...seed];
}

function addDemoMessage(invitationId: string, author: string, content: string): Message {
  const msg: Message = {
    id: `demo-msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    invitationId,
    author,
    content,
    createdAt: new Date().toISOString(),
    approved: true,
  };
  const key = `vitana_demo_messages_${invitationId}`;
  const existing = readDemoSessionValue<Message[]>(key, []);
  writeDemoSessionValue(key, [msg, ...existing]);
  return msg;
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

export function getMessagePreview(template: string, name: string, guestSlug: string, origin: string, eventSlug: string, coupleNames: string = ""): string {
  const url = `${origin}/${eventSlug}/${guestSlug}`;
  return template.replace(/\{\{nome\}\}/g, name).replace(/\{\{link\}\}/g, url).replace(/\{\{casal\}\}/g, coupleNames);
}

/** Sends (WhatsApp) or records (MANUAL) a message to a guest. `withImage`
 * attaches the guest's image invite to a WhatsApp message (src/lib/invite-image.ts). */
export async function logSentMessage(guestId: string, channel: 'WHATSAPP' | 'MANUAL', message: string, withImage = false): Promise<boolean> {
  try {
    const res = await fetch(`/api/guests/${guestId}/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, message, withImage })
    });
    return res.ok;
  } catch {
    return false;
  }
}


