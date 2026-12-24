// The public sample invitations (`/demo-mpingo`, `/demo-princesa`, ...): their content,
// the old slugs that redirect to them, and the guestbook that keeps a
// visitor's messages in their own browser tab instead of the database.
import type { GalleryImage, Guest, Invitation, Message } from './invitations';
import { birthdayInvitationDefaults } from './invitation-types';
import { templateSetup } from './template-setup';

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

/** A free-licence photo from Unsplash, which asks for it to be loaded from there. */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?q=75&w=1200&auto=format`;
const REVISTA_PHOTO = unsplash('1606216794074-735e91aa2c92');

/** Drawings (public/demo-art) for a demo that shouldn't show anyone's photos:
 * bundled with the app, so they need no storage. */
export const DEMO_ART = "/demo-art";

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
 * A birthday demo starts from what a new birthday invitation gets
 * (birthdayInvitationDefaults: no couple, parents, story, gift list or
 * tables), published, with music and the cover. No photos of its own: the
 * demo photos are of a couple (a birthday can use DEMO_ART's drawings).
 */
function birthdayDemo(details: Parameters<typeof birthdayInvitationDefaults>[0], own: Partial<Invitation>): Invitation {
  return {
    ...(birthdayInvitationDefaults(details) as Partial<Invitation>),
    status: 'PUBLISHED',
    createdAt: '2026-12-21T12:00:00.000Z',
    musicUrl: DEMO_MUSIC_URL,
    showSplash: true,
    showGallery: false,
    ...own,
  } as Invitation;
}

/**
 * The public demo invitations, weddings and birthdays, each on its own
 * template still offered (templatesFor()) and fully populated, so a visitor
 * sees a real invitation rather than an empty shell. Keyed by the slug it's
 * served at under `/[slug]`. The templates that are no longer offered lost
 * their demos; their slugs redirect to /demos (DEMO_SLUG_REDIRECTS).
 */
export const DEMO_INVITATIONS: Record<string, Invitation> = {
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
    // "Quantos vêm?" and the companion names, shown on the RSVP form with
    // DEMO_RSVP_GUEST's party.
    askAttendingCount: true,
    askCompanionNames: true,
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

  "demo-revista": {
    ...DEMO_BASE,
    ...templateSetup('revista'),
    id: 'demo-revista',
    title: 'Revista Demo: Naira & Ivan',
    brideName: 'Naira',
    groomName: 'Ivan',
    eventDate: '2027-05-22T15:00:00.000Z',
    location: 'Marginal de Maputo',
    splashImage: REVISTA_PHOTO,
    splashFocus: '50% 62%',
    // The groom and the bride from the same photo, turned to face each other.
    groomImage: `${REVISTA_PHOTO}&rect=1931,2887,1245,1658&flip=h`,
    brideImage: `${REVISTA_PHOTO}&rect=946,2987,996,1328&flip=h`,
    storyImage: unsplash('1532712938310-34cb3982ef74'),
    galleryTitle: 'O Ensaio',
    galleryImages: [
      { url: unsplash('1520854221256-17451cc331bf') },
      { url: unsplash('1460978812857-470ed1c77af0') },
      { url: unsplash('1529636798458-92182e662485') },
      { url: unsplash('1519225421980-715cb0215aed') },
    ],
    programTitle: 'O Programa',
    rsvpTitle: 'Contamos convosco?',
    storyTitle: 'A Nossa História',
    storyContent: 'Um elevador avariado, vinte minutos de conversa e um café que ficou por beber. Três anos depois, continuamos a rir-nos das mesmas coisas.',
    programItems: [
      { id: '1', time: '15:00', title: 'Cerimónia', location: 'Jardim da Marginal' },
      { id: '2', time: '17:00', title: 'Cocktail ao Pôr do Sol', location: 'Terraço' },
      { id: '3', time: '19:30', title: 'Jantar e Festa', location: 'Sala Principal' }
    ],
    dressCode: 'Cocktail',
    registryItems: [
      { id: 'r1', name: 'Máquina de Café' },
      { id: 'r2', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Naira Langa', accountNumber: '842217064' },
    ],
    coupleTitle: 'Vinte Minutos Bastaram',
    coupleSubtitle: 'E agora queremos a vida toda',
  } as Invitation,

  "demo-portas-do-jardim": {
    ...DEMO_BASE,
    ...templateSetup('portas-do-jardim'),
    id: 'demo-portas-do-jardim',
    title: 'Portas do Jardim Demo: Lurdes & Amílcar',
    brideName: 'Lurdes',
    groomName: 'Amílcar',
    brideMother: 'Graça Muianga',
    brideFather: 'Alberto Muianga',
    groomMother: 'Fátima Nhaca',
    groomFather: 'Jorge Nhaca',
    eventDate: '2027-09-04T10:00:00.000Z',
    location: 'Namaacha',
    programTitle: 'O Nosso Dia',
    galleryTitle: 'No Jardim',
    rsvpTitle: 'Confirme a sua presença',
    storyTitle: 'Onde Tudo Floresceu',
    storyContent: 'Crescemos na mesma rua e só nos encontrámos anos mais tarde, num jardim cheio de gente. É num jardim que queremos dizer que sim.',
    programItems: [
      { id: '1', time: '10:00', title: 'Cerimónia Religiosa', location: 'Capela do Jardim', directions: 'Entrada pelo portão verde' },
      { id: '2', time: '12:00', title: 'Sessão de Fotos', location: 'Alameda das Árvores' },
      { id: '3', time: '13:00', title: 'Almoço', location: 'Tenda do Relvado', directions: 'Cinco minutos a pé da capela' },
      { id: '4', time: '16:00', title: 'Música e Dança', location: 'Relvado' }
    ],
    programNote: 'A tarde é ao ar livre: tragam calçado confortável.',
    registryItems: [
      { id: 'r1', name: 'Jogo de Chá' },
      { id: 'r2', name: 'Plantas para a Varanda' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'EMOLA', accountHolder: 'Amílcar Nhaca', accountNumber: '866160371' },
    ],
    coupleTitle: 'Da Mesma Rua ao Mesmo Altar',
    coupleSubtitle: 'Venham florescer connosco',
  } as Invitation,

  "demo-album": {
    ...DEMO_BASE,
    ...templateSetup('album'),
    id: 'demo-album',
    title: 'Álbum Demo: Célia & Nuno',
    brideName: 'Célia',
    groomName: 'Nuno',
    eventDate: '2027-07-17T14:00:00.000Z',
    location: 'Bilene',
    programTitle: 'O Grande Dia',
    galleryTitle: 'O Nosso Álbum',
    rsvpTitle: 'Confirme a sua presença',
    galleryImages: [
      { url: DEMO_GALLERY_IMAGES[0].url, caption: 'O primeiro passeio' },
      { url: DEMO_GALLERY_IMAGES[1].url, caption: 'Aquele domingo' },
      { url: DEMO_GALLERY_IMAGES[2].url, caption: 'O dia do sim' },
      { url: DEMO_GALLERY_IMAGES[3].url, caption: 'Só nós dois' },
    ],
    storyTitle: 'Página Um',
    storyContent: 'Tudo começou com uma máquina fotográfica emprestada e um rolo por acabar. Ainda guardamos as fotografias tremidas.',
    programItems: [
      { id: '1', time: '14:00', title: 'Cerimónia', location: 'À Beira da Lagoa' },
      { id: '2', time: '16:00', title: 'Copo d\'Água', location: 'Casa da Praia' }
    ],
    coupleNote: 'Faltam as fotografias mais importantes: as que vamos tirar convosco.',
    registryItems: [
      { id: 'r1', name: 'Máquina Fotográfica' },
      { id: 'r2', name: 'Contribuição para a Lua de Mel' },
    ],
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Célia Tembe', accountNumber: '842217064' },
    ],
    coupleTitle: 'Uma Fotografia de Cada Vez',
    coupleSubtitle: 'E a próxima é convosco',
  } as Invitation,

  // A little girl's first birthday, set up the way a real family used the
  // template: envelope, arch all in gold, balloons, verse, captioned gallery
  // and a closing note. Everyone and everywhere in it is made up.
  "demo-princesa": birthdayDemo(
    { honoreeName: 'Kiara Mabunda', honoreePronoun: 'ela', honoreeAge: 1, honoreeRelation: 'filho', hostsLine: 'Celina e Arlindo Mabunda', templateId: 'lilas-ouro-rosa' },
    {
      id: 'demo-princesa',
      title: 'Lilás e Ouro Rosa Demo: Kiara',
      eventDate: '2027-03-20T13:00:00.000Z',
      rsvpDeadlineDate: '2027-03-06T00:00:00.000Z',
      location: 'Jardim das Acácias, Maputo',
      message: 'A sua presença vai tornar este dia ainda mais especial. Venha celebrar connosco!',
      splashImage: `${DEMO_ART}/capa.jpg`,
      splashStyle: 'envelope',
      splashReveal: true,
      regalGoldFrame: true,
      customColors: { primary: '#952fa2' },
      decoration: 'balloons',
      specialEffect: 'balloons',
      dateStyle: 'calendar',
      verseText: 'Tudo crê, tudo espera, tudo suporta.',
      verseRef: '1 Cor 13:7',
      programItems: [
        { id: '1', time: '13:00', title: 'Celebração', location: 'Jardim das Acácias' },
      ],
      programNote: 'Vamos ter muitas brincadeiras para pais e crianças.',
      showGallery: true,
      galleryLayout: 'grid',
      galleryImages: [
        { url: `${DEMO_ART}/lua.jpg`, caption: 'Antes de chegares, já sonhávamos contigo.' },
        { url: `${DEMO_ART}/sapatinhos.jpg`, caption: 'Os primeiros passos de uma grande aventura.' },
        { url: `${DEMO_ART}/bolo.jpg`, caption: 'E, num instante, já faz um ano!' },
      ],
      closingImage: `${DEMO_ART}/familia.jpg`,
      closingText: 'Há um ano, a nossa casa ficou mais cheia de luz.\n\nEntre **sorrisos, colo e muitas descobertas**, a [cor:principal]**Kiara**[/cor] ensinou-nos a ver o mundo de novo.\n\nNo dia *20 de Março de 2027*, queremos celebrar o seu primeiro ano com quem mais gostamos.\n\nCom muito amor e gratidão',
      closingSignature: 'Celina e Arlindo',
      closingPlacement: 'messages',
      askAttendingCount: true,
      askCompanionNames: true,
    },
  ),

  "demo-princesa-de-deus": birthdayDemo(
    { honoreeName: 'Yara Cossa', honoreePronoun: 'ela', honoreeAge: 7, honoreeRelation: 'filho', hostsLine: 'Com carinho, Marta e Hélio', templateId: 'princesa-de-deus' },
    {
      id: 'demo-princesa-de-deus',
      title: 'Princesa de Deus Demo: Yara',
      eventDate: '2027-04-17T14:00:00.000Z',
      location: 'Jardim Tunduru, Maputo',
      programItems: [
        { id: '1', time: '14:00', title: 'Chegada e Brincadeiras', location: 'Jardim Tunduru' },
        { id: '2', time: '15:30', title: 'Teatro de Fantoches', location: 'Coreto do Jardim' },
        { id: '3', time: '16:30', title: 'Bolo e Parabéns', location: 'Tenda Real' },
      ],
      programNote: 'Vamos ter muitas brincadeiras para pais e crianças.',
      dressCode: 'Princesas e príncipes',
    },
  ),

  "demo-noite-de-festa": birthdayDemo(
    { honoreeName: 'Edson Macuácua', honoreePronoun: 'ele', honoreeAge: 40, honoreeRelation: 'proprio', templateId: 'noite-de-festa' },
    {
      id: 'demo-noite-de-festa',
      title: 'Noite de Festa Demo: Edson',
      eventDate: '2027-06-12T19:00:00.000Z',
      location: 'Clube Naval, Maputo',
      programItems: [
        { id: '1', time: '19:00', title: 'Cocktail de Boas-Vindas', location: 'Terraço do Clube Naval' },
        { id: '2', time: '20:30', title: 'Jantar', location: 'Salão Principal' },
        { id: '3', time: '22:00', title: 'Bolo e Música ao Vivo', location: 'Pista de Dança' },
      ],
      dressCode: 'Smart Casual',
      askAttendingCount: true,
    },
  ),

  "demo-livro-de-historias": birthdayDemo(
    { honoreeName: 'Denzel Uamusse', honoreePronoun: 'ele', honoreeAge: 4, honoreeRelation: 'filho', hostsLine: 'Os pais do Denzel', templateId: 'livro-de-historias' },
    {
      id: 'demo-livro-de-historias',
      title: 'Livro de Histórias Demo: Denzel',
      eventDate: '2027-08-14T14:00:00.000Z',
      location: 'Jardim dos Professores, Maputo',
      splashImage: `${DEMO_ART}/lua.jpg`,
      splashIntro: 'Era uma vez…',
      splashButton: 'Abrir o livro',
      message: 'Era uma vez um menino que ia fazer quatro anos e queria todos os amigos na sua festa.',
      programItems: [
        { id: '1', time: '14:00', title: 'Hora do Conto', location: 'Debaixo da Mangueira' },
        { id: '2', time: '15:00', title: 'Jogos e Música', location: 'Relvado' },
        { id: '3', time: '16:30', title: 'Bolo e Parabéns', location: 'Mesa Grande' },
      ],
      showGallery: true,
      galleryTitle: 'Os Capítulos',
      galleryImages: [
        { url: `${DEMO_ART}/capa.jpg`, caption: 'O herói da história' },
        { url: `${DEMO_ART}/sapatinhos.jpg`, caption: 'Os primeiros passos' },
        { url: `${DEMO_ART}/bolo.jpg`, caption: 'E chegou a festa' },
      ],
    },
  ),
};

/**
 * Old demo URLs → the slug each one lives at now. The demos were renamed
 * (e.g. Onyx Royale → Mpingo Real) and their slugs followed; the old ones
 * permanently redirect (src/app/[eventSlug]/page.tsx) so links already
 * shared keep working, or to /demos when their template is no longer offered.
 */
/**
 * A sample party for a demo's RSVP form when it shows "Quantos vêm?" or the
 * companion names (Invitation.askAttendingCount/askCompanionNames), which
 * only appear for a guest invited with others. Only the RSVP form gets it:
 * the rest of the demo stays unpersonalized, and answering stays local.
 */
export function demoRsvpGuest(inv: Invitation): Guest | null {
  if (!isDemoInvitationId(inv.id) || !(inv.askAttendingCount || inv.askCompanionNames)) return null;
  return { id: "demo-guest", invitationId: inv.id, name: "Família Silva", count: 3, status: "PENDING", companionNames: JSON.stringify(["Rui Silva"]) };
}

export const DEMO_SLUG_REDIRECTS: Record<string, string> = {
  "demo-onyx": "demo-mpingo",
  // The demos of the templates no longer offered (templates.ts, retired),
  // and their own old slugs: the gallery of the ones that are.
  "demo": "demos",
  "demo-polana": "demos",
  "demo-bazaruto": "demos",
  "demo-jacaranda": "demos",
  "demo-sakura": "demos",
  "demo-makonde": "demos",
  "demo-minimal": "demos",
  "demo-gorongosa": "demos",
  "demo-emerald": "demos",
  "demo-tofo": "demos",
  "demo-capulana": "demos",
};

/** The DEMO_INVITATIONS key for `slug`, following DEMO_SLUG_REDIRECTS. */
export function canonicalDemoSlug(slug: string): string {
  return Object.hasOwn(DEMO_SLUG_REDIRECTS, slug) ? DEMO_SLUG_REDIRECTS[slug] : slug;
}

export const DEMO_INVITATIONS_BY_ID: Record<string, Invitation> = Object.fromEntries(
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

const DEMO_BIRTHDAY_SEED_MESSAGES: Omit<Message, 'invitationId'>[] = [
  { ...DEMO_SEED_MESSAGES[0], content: 'Muitos parabéns! Que seja um dia cheio de alegria! 🎂' },
  { ...DEMO_SEED_MESSAGES[1], content: 'Mal posso esperar para celebrar convosco! 🎈' },
];

export function getDemoMessages(invitationId: string): Message[] {
  const own = readDemoSessionValue<Message[]>(`vitana_demo_messages_${invitationId}`, []);
  const birthday = DEMO_INVITATIONS_BY_ID[invitationId]?.type === 'birthday';
  const seed = (birthday ? DEMO_BIRTHDAY_SEED_MESSAGES : DEMO_SEED_MESSAGES).map(m => ({ ...m, invitationId }));
  return [...own, ...seed];
}

export function addDemoMessage(invitationId: string, author: string, content: string): Message {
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
