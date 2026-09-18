import { pluralizeGreeting } from "@/lib/guests/messageTemplates";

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
  showRegistry: boolean;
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
  layout?: 'centered';
  borderStyle?: 'none' | 'thin' | 'ornate';
  programAlignment?: 'left' | 'center' | 'right';
  requireMessageModeration?: boolean;
  specialEffect?: 'petals' | 'confetti' | 'none';
  showSplash?: boolean;
  splashStyle?: 'envelope' | 'clean' | 'hero' | 'gatefold';
  showParents?: boolean;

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
  /** Auto-sends a WhatsApp message with the guest's table once seatingRevealDate arrives (see POST /api/cron/table-reveal). Defaults to true. */
  notifyGuestOnTableReveal?: boolean;

  /** Daily "days left" WhatsApp sent to the couple themselves, not a guest (see POST /api/cron/countdown). Defaults to false. */
  countdownReminderEnabled?: boolean;
  /** Phone numbers (local 9-digit format) to receive the daily countdown — typically the owner and their partner. */
  countdownRecipientPhones: string[];
  /** Null means "use the app default" — see DEFAULT_COUNTDOWN_TEMPLATE in src/lib/countdown-notifications.ts. */
  countdownReminderTemplate?: string | null;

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
  claimed?: boolean;
  claimedBy?: string;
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
  tableId?: string;
  createdAt?: string;
  openedCount?: number;
  message?: string;
  /** Outcome of the most recent message attempt to this guest (server-derived
   * from SentMessage — never client-only state). Null/undefined = never contacted. */
  lastMessageStatus?: 'SENT' | 'FAILED' | null;
  lastMessageChannel?: 'SMS' | 'WHATSAPP' | 'MANUAL' | null;
  lastMessageAt?: string | null;
}

export interface SentMessage {
  id: string;
  guestId: string;
  guest?: {
    name: string;
    phone: string | null;
  };
  invitationId: string;
  channel: 'SMS' | 'WHATSAPP' | 'MANUAL';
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
 * used to keep guest messages and registry claims scoped to the visitor's
 * own browser session instead of touching the database. */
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
  welcomeText: 'Convidam vos ao',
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
    title: 'Vitana Premium Demo: Sarah & Michael',
    brideName: 'Sarah',
    groomName: 'Michael',
    brideMother: 'Helena Costa',
    brideFather: 'João Costa',
    groomMother: 'Catherine Bennett',
    groomFather: 'Robert Bennett',
    eventDate: '2026-12-25T17:00:00.000Z',
    location: 'Palácio de Queluz, Portugal',
    templateId: 'vitana',
    galleryLayout: 'stacked',
    storyTitle: 'Nossa Jornada',
    storyContent: 'Tudo começou numa tarde chuvosa em Lisboa. O que parecia um encontro casual transformou-se no amor de uma vida.',
    programItems: [
      { id: '1', time: '17:00', title: 'Cerimónia Religiosa', location: 'Capela Real' },
      { id: '2', time: '18:30', title: 'Cocktail de Boas-vindas', location: 'Jardins Superiores' },
      { id: '3', time: '20:00', title: 'Jantar de Gala', location: 'Salão do Trono' }
    ],
    registryItems: [
      { id: 'r1', name: 'Jogo de Copos de Cristal' },
      { id: 'r2', name: 'Máquina de Café Premium' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Sarah Bennett', accountNumber: '841112233' },
      { id: 'a2', type: 'IBAN', bankName: 'Millennium BIM', accountHolder: 'Sarah Bennett', accountNumber: 'PT50 0000 0000 0000 0000 0' },
    ],
    specialEffect: 'petals',
    splashStyle: 'envelope',
    coupleTitle: 'Dois Caminhos, Um Destino',
    coupleSubtitle: 'Onde o amor se une para sempre',
  } as Invitation,

  "demo-onyx": {
    ...DEMO_BASE,
    id: 'demo-onyx',
    title: 'Onyx Royale Demo: Elena & Daniel',
    brideName: 'Elena',
    groomName: 'Daniel',
    brideMother: 'Isabel Nunes',
    brideFather: 'Ricardo Nunes',
    groomMother: 'Teresa Almeida',
    groomFather: 'Vasco Almeida',
    eventDate: '2027-02-14T19:00:00.000Z',
    location: 'Torre de Belém, Lisboa',
    templateId: 'onyx',
    galleryLayout: 'masonry',
    storyTitle: 'Uma Noite Inesquecível',
    storyContent: 'Conhecemo-nos numa gala de inverno, sob as luzes de um candelabro. Desde então, cada noite ao vosso lado é a nossa favorita.',
    programItems: [
      { id: '1', time: '19:00', title: 'Cerimónia à Luz de Velas', location: 'Pátio da Torre' },
      { id: '2', time: '20:30', title: 'Jantar de Gala', location: 'Salão Dourado' },
      { id: '3', time: '23:00', title: 'Baile da Meia-Noite', location: 'Terraço Panorâmico' }
    ],
    registryItems: [
      { id: 'r1', name: 'Serviço de Jantar em Porcelana' },
      { id: 'r2', name: 'Garrafeira de Vinhos' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Elena Nunes', accountNumber: '842223344' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Elena Nunes', accountNumber: '862223344' },
    ],
    specialEffect: 'none',
    splashStyle: 'hero',
    coupleTitle: 'Dois Destinos, Uma Coroa',
    coupleSubtitle: 'Onde a elegância encontra a eternidade',
  } as Invitation,

  "demo-bazaruto": {
    ...DEMO_BASE,
    id: 'demo-bazaruto',
    title: 'Bazaruto Sun Demo: Amara & Tiago',
    brideName: 'Amara',
    groomName: 'Tiago',
    brideMother: 'Fátima Chissano',
    brideFather: 'Eusébio Chissano',
    groomMother: 'Lurdes Machado',
    groomFather: 'Carlos Machado',
    eventDate: '2027-06-20T16:00:00.000Z',
    location: 'Ilha de Bazaruto, Moçambique',
    templateId: 'bazaruto',
    galleryLayout: 'carousel',
    storyTitle: 'Ao Sabor da Maré',
    storyContent: 'Foi numa travessia de dhow ao pôr-do-sol que percebemos: queríamos passar todos os dias assim, um ao lado do outro.',
    programItems: [
      { id: '1', time: '16:00', title: 'Cerimónia na Praia', location: 'Duna Vermelha' },
      { id: '2', time: '17:30', title: 'Cocktail ao Pôr-do-Sol', location: 'Bar da Praia' },
      { id: '3', time: '19:30', title: 'Jantar sob as Estrelas', location: 'Terraço do Resort' }
    ],
    registryItems: [
      { id: 'r1', name: 'Equipamento de Snorkel para Dois' },
      { id: 'r2', name: 'Set de Piquenique na Praia' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Amara Chissano', accountNumber: '843334455' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Amara Chissano', accountNumber: '863334455' },
    ],
    specialEffect: 'confetti',
    splashStyle: 'gatefold',
    coupleTitle: 'Duas Marés, Um Só Oceano',
    coupleSubtitle: 'Onde o sol e o mar se encontram para sempre',
  } as Invitation,

  "demo-sakura": {
    ...DEMO_BASE,
    id: 'demo-sakura',
    title: 'Sakura Soft Demo: Mei & Paulo',
    brideName: 'Mei',
    groomName: 'Paulo',
    brideMother: 'Lin Wong',
    brideFather: 'Wei Wong',
    groomMother: 'Graça Fonseca',
    groomFather: 'Nuno Fonseca',
    eventDate: '2027-04-03T15:00:00.000Z',
    location: 'Jardim Botânico, Maputo',
    templateId: 'sakura',
    galleryLayout: 'grid',
    storyTitle: 'Sob as Cerejeiras',
    storyContent: 'Um passeio de primavera, uma conversa que não queríamos que acabasse. Desde esse dia, escolhemos florescer juntos.',
    programItems: [
      { id: '1', time: '15:00', title: 'Cerimónia no Jardim', location: 'Alameda das Cerejeiras' },
      { id: '2', time: '16:30', title: 'Chá da Tarde', location: 'Pavilhão de Chá' },
      { id: '3', time: '19:00', title: 'Jantar Íntimo', location: 'Salão de Jade' }
    ],
    registryItems: [
      { id: 'r1', name: 'Jogo de Chá de Porcelana' },
      { id: 'r2', name: 'Roupa de Cama de Linho' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Mei Fonseca', accountNumber: '844445566' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Mei Fonseca', accountNumber: '864445566' },
    ],
    specialEffect: 'petals',
    splashStyle: 'envelope',
    coupleTitle: 'Duas Pétalas, Um Só Ramo',
    coupleSubtitle: 'Onde a delicadeza se torna eternidade',
  } as Invitation,

  "demo-minimal": {
    ...DEMO_BASE,
    id: 'demo-minimal',
    title: 'Nordic Clean Demo: Erik & Nadia',
    brideName: 'Nadia',
    groomName: 'Erik',
    brideMother: 'Sofia Rocha',
    brideFather: 'Miguel Rocha',
    groomMother: 'Ingrid Larsen',
    groomFather: 'Lars Larsen',
    eventDate: '2027-03-01T17:00:00.000Z',
    location: 'Estúdio Industrial, Maputo',
    templateId: 'minimal',
    galleryLayout: 'grid',
    storyTitle: 'Simplesmente Nós',
    storyContent: 'Sem grandes discursos: apenas dois cafés, uma tarde tranquila, e a certeza silenciosa de que era isto que procurávamos.',
    programItems: [
      { id: '1', time: '17:00', title: 'Cerimónia', location: 'Galeria Principal' },
      { id: '2', time: '18:00', title: 'Cocktail', location: 'Pátio Interior' },
      { id: '3', time: '19:30', title: 'Jantar', location: 'Sala Branca' }
    ],
    registryItems: [
      { id: 'r1', name: 'Máquina de Café de Especialidade' },
      { id: 'r2', name: 'Peça de Design Escandinavo' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Nadia Larsen', accountNumber: '845556677' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Nadia Larsen', accountNumber: '865556677' },
    ],
    specialEffect: 'none',
    splashStyle: 'clean',
    coupleTitle: 'Duas Linhas, Um Só Traço',
    coupleSubtitle: 'Onde o essencial é tudo o que importa',
  } as Invitation,

  "demo-emerald": {
    ...DEMO_BASE,
    id: 'demo-emerald',
    title: 'Emerald Garden Demo: Isabela & Rafael',
    brideName: 'Isabela',
    groomName: 'Rafael',
    brideMother: 'Cristina Matos',
    brideFather: 'Duarte Matos',
    groomMother: 'Beatriz Pereira',
    groomFather: 'Henrique Pereira',
    eventDate: '2027-05-15T16:30:00.000Z',
    location: 'Jardim Tunduru, Maputo',
    templateId: 'emerald',
    galleryLayout: 'masonry',
    storyTitle: 'Entre Folhas e Flores',
    storyContent: 'Um piquenique de domingo entre roseiras centenárias marcou o início de tudo. Hoje, o jardim é testemunha do nosso "sim".',
    programItems: [
      { id: '1', time: '16:30', title: 'Cerimónia no Jardim', location: 'Coreto Histórico' },
      { id: '2', time: '18:00', title: 'Cocktail entre Árvores', location: 'Alameda Central' },
      { id: '3', time: '19:30', title: 'Jantar ao Ar Livre', location: 'Terraço do Jardim' }
    ],
    registryItems: [
      { id: 'r1', name: 'Coleção de Plantas Ornamentais' },
      { id: 'r2', name: 'Jogo de Jardinagem' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Isabela Pereira', accountNumber: '846667788' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Isabela Pereira', accountNumber: '866667788' },
    ],
    specialEffect: 'petals',
    splashStyle: 'hero',
    coupleTitle: 'Duas Raízes, Um Só Jardim',
    coupleSubtitle: 'Onde o amor cresce a cada estação',
  } as Invitation,

  "demo-tofo": {
    ...DEMO_BASE,
    id: 'demo-tofo',
    title: 'Tofo Azure Demo: Nadia & Lucas',
    brideName: 'Nadia',
    groomName: 'Lucas',
    brideMother: 'Sandra Cossa',
    brideFather: 'Armando Cossa',
    groomMother: 'Patrícia Ferreira',
    groomFather: 'Bruno Ferreira',
    eventDate: '2027-07-10T15:30:00.000Z',
    location: 'Praia do Tofo, Inhambane',
    templateId: 'tofo',
    galleryLayout: 'stacked',
    storyTitle: 'Águas Profundas',
    storyContent: 'Mergulhámos juntos por acaso numa manhã de férias e nunca mais voltámos à superfície separados. O Tofo tornou-se o nosso lugar.',
    programItems: [
      { id: '1', time: '15:30', title: 'Cerimónia na Praia', location: 'Ponta do Tofo' },
      { id: '2', time: '17:00', title: 'Mergulho Simbólico', location: 'Baía Azul' },
      { id: '3', time: '19:00', title: 'Jantar à Beira-Mar', location: 'Barraca do Tofo' }
    ],
    registryItems: [
      { id: 'r1', name: 'Curso de Mergulho para Dois' },
      { id: 'r2', name: 'Kit de Snorkel Premium' },
      { id: 'r3', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Nadia Ferreira', accountNumber: '847778899' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Nadia Ferreira', accountNumber: '867778899' },
    ],
    specialEffect: 'confetti',
    splashStyle: 'gatefold',
    coupleTitle: 'Duas Correntes, Um Só Mar',
    coupleSubtitle: 'Onde a aventura encontra o para sempre',
  } as Invitation,
};

/** Backward-compatible single-demo export — the original "/demo" content. */
export const DEMO_INVITATION: Invitation = DEMO_INVITATIONS.demo;

const DEMO_INVITATIONS_BY_ID: Record<string, Invitation> = Object.fromEntries(
  Object.values(DEMO_INVITATIONS).map(inv => [inv.id, inv])
);

// ── Demo-only session persistence ──────────────────────────────────────────
// Demo invitations aren't real database rows, and we don't want a stray
// visitor's test message or registry claim to look like it came from a real
// guest — so for any demo id, guestbook messages and registry claims are
// kept in sessionStorage (this browser tab's session only, cleared when it
// closes) instead of ever reaching the API.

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
  { id: 'demo-seed-1', author: 'Ana Silva', content: 'Que casal maravilhoso! Muitas felicidades! 💍', createdAt: '2026-08-01T10:00:00.000Z', approved: true },
  { id: 'demo-seed-2', author: 'João Santos', content: 'Mal posso esperar para celebrar convosco! 🥂', createdAt: '2026-08-03T15:30:00.000Z', approved: true },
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

/** itemId -> name of whoever claimed it, for the current session only. */
export function getDemoRegistryClaims(invitationId: string): Record<string, string> {
  return readDemoSessionValue<Record<string, string>>(`vitana_demo_registry_${invitationId}`, {});
}

function setDemoRegistryClaim(invitationId: string, itemId: string, claimedBy: string | null): void {
  const key = `vitana_demo_registry_${invitationId}`;
  const claims = readDemoSessionValue<Record<string, string>>(key, {});
  if (claimedBy) {
    claims[itemId] = claimedBy;
  } else {
    delete claims[itemId];
  }
  writeDemoSessionValue(key, claims);
}

// ── Invitations ──────────────────────────────────────────────────────────────

export async function getInvitations(): Promise<Invitation[]> {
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
    title: `Casamento de ${data.brideName || 'Noiva'} & ${data.groomName || 'Noivo'}`,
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

export async function getGuest(id: string): Promise<Guest | null> {
  try {
    const res = await fetch(`/api/guests/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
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
    return [{ id: 'table-family', invitationId, name: 'Família & Amigos', capacity: 10 }];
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

export async function claimRegistryItem(invitationId: string, itemId: string, claimedBy: string, guestId?: string): Promise<boolean> {
  if (isDemoInvitationId(invitationId)) {
    setDemoRegistryClaim(invitationId, itemId, claimedBy);
    return true;
  }
  try {
    const res = await fetch(`/api/invitations/${invitationId}/registry/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, claimedBy, action: "claim", guestId })
    });
    return res.ok;
  } catch { return false; }
}

export async function unclaimRegistryItem(invitationId: string, itemId: string): Promise<boolean> {
  if (isDemoInvitationId(invitationId)) {
    setDemoRegistryClaim(invitationId, itemId, null);
    return true;
  }
  try {
    const res = await fetch(`/api/invitations/${invitationId}/registry/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, action: "unclaim" })
    });
    return res.ok;
  } catch { return false; }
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

export async function logWhatsAppShare(guestId: string, message: string): Promise<boolean> {
  return logSentMessage(guestId, "WHATSAPP", message);
}

/** Logs a guest as manually contacted (e.g. messaged outside the app)
 * without dispatching anything — unlike the old client-only "mark as
 * shared" toggle, this creates a real, auditable SentMessage row. */
export async function logManualShare(guestId: string, message: string): Promise<boolean> {
  return logSentMessage(guestId, "MANUAL", message);
}

export function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

export function cleanAndFormatPhone(phone: string): string {
  const clean = phone.replace(/\D/g, "");
  if (clean.startsWith("258") && clean.length === 12) {
    return clean;
  }
  if (clean.length === 9 && clean.startsWith("8")) {
    return `258${clean}`;
  }
  return clean;
}

export function getMessagePreview(template: string, name: string, guestSlug: string, origin: string, eventSlug: string, coupleNames: string = "", guestCount?: number | null): string {
  const url = `${origin}/${eventSlug}/${guestSlug}`;
  const filled = template.replace(/\{\{nome\}\}/g, name).replace(/\{\{link\}\}/g, url).replace(/\{\{casal\}\}/g, coupleNames);
  return pluralizeGreeting(filled, guestCount);
}

export function openSMSShare({ phone, message }: { phone: string; message: string }) {
  const cleanPhone = cleanAndFormatPhone(phone);
  const encodedText = encodeURIComponent(message);
  const isIos = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const smsUrl = `sms:${cleanPhone}${isIos ? '&' : '?'}body=${encodedText}`;
  window.open(smsUrl, "_blank");
}

export async function logSentMessage(guestId: string, channel: 'SMS' | 'WHATSAPP' | 'MANUAL', message: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/guests/${guestId}/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, message })
    });
    return res.ok;
  } catch {
    return false;
  }
}


