// The public sample invitations (`/demo`, `/demo-mpingo`, ...): their content,
// the old slugs that redirect to them, and the guestbook that keeps a
// visitor's messages in their own browser tab instead of the database.
import type { GalleryImage, Guest, Invitation, Message } from './invitations';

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
};

/**
 * Old demo URLs → the slug each one lives at now. The demos were renamed
 * (e.g. Onyx Royale → Mpingo Real) and their slugs followed; the old ones
 * permanently redirect (src/app/[eventSlug]/page.tsx) so links already
 * shared keep working. "demo-polana" is a name-matching alias for the
 * flagship "/demo", which stays canonical.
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
  "demo-sakura": "demo-jacaranda",
  "demo-minimal": "demo-makonde",
  "demo-emerald": "demo-gorongosa",
  "demo-polana": "demo",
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

export function getDemoMessages(invitationId: string): Message[] {
  const own = readDemoSessionValue<Message[]>(`vitana_demo_messages_${invitationId}`, []);
  const seed = DEMO_SEED_MESSAGES.map(m => ({ ...m, invitationId }));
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
