// The public sample invitations (`/demo-mpingo`, `/demo-princesa`, ...): their content,
// the old slugs that redirect to them, and the guestbook that keeps a
// visitor's messages in their own browser tab instead of the database.
import type { GalleryImage, Guest, Invitation, Message } from './invitations';
import { birthdayInvitationDefaults } from './invitation-types';
import { templateStart } from './template-setup';

/** Any id/slug starting with "demo" is a fixture, never a real invitation
 * (real ones get a cuid() from Prisma, which never starts with "demo") —
 * used to keep guest messages scoped to the visitor's own browser session
 * instead of touching the database. */
export function isDemoInvitationId(id: string | null | undefined): boolean {
  return !!id && id.startsWith('demo');
}

const DEMO_MUSIC_URL = "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-music.mp3";

/** Our own drawings (public/demo-art), bundled with the app, so they need no
 * storage. No demo shows a photo: neither a real person nor someone else's picture. */
export const DEMO_ART = "/demo-art";

/** Each wedding demo's own drawn couple (public/demo-art/casais, by
 * scripts/demo-couples.mjs), so no two demos show the same people. Keep the
 * file names: an invitation copied from a demo links to them. */
const couplePhotos = (couple: string, story: string): Pick<Invitation, "splashImage" | "groomImage" | "brideImage" | "storyImage"> => {
  const photo = (name: string) => `${DEMO_ART}/casais/${couple}-${name}.jpg`;
  return { splashImage: photo("capa"), groomImage: photo("noivo"), brideImage: photo("noiva"), storyImage: photo(story) };
};
const coupleGallery = (couple: string, ...captions: (string | undefined)[]): GalleryImage[] =>
  captions.map((caption, i) => ({ url: `${DEMO_ART}/casais/${couple}-${i + 1}.jpg`, ...(caption ? { caption } : {}) }));

/** Shared by every wedding demo. Each then starts from its template
 * (templateStart), exactly what a couple who picks it gets, and shows only
 * that template's own features: no two demos show off the same ones. The
 * gift list is shown by demo-mpingo and the tables by demo-marfim alone. */
const DEMO_BASE: Partial<Invitation> = {
  welcomeText: 'Convidam-vos para o',
  eventTitle: 'Casamento',
  parentsText: 'Com a bênção de Deus e de',
  nameOrder: 'groom-first', // as every new invitation has it
  status: 'PUBLISHED',
  createdAt: '2026-05-16T12:00:00.000Z',
  showCountdown: true,
  showVideo: false,
  showGuestbook: true,
  showGallery: true,
  showStory: true,
  showProgram: true,
  musicUrl: DEMO_MUSIC_URL,
  showSeating: false,
  showRegistry: false,
  showSplash: true,
};

/**
 * A birthday demo starts from what a new birthday invitation gets
 * (birthdayInvitationDefaults: no couple, parents, story, gift list or
 * tables), published, with music and the cover. No pictures of its own: the
 * couples' are for weddings (a birthday can use DEMO_ART's drawings).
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
    ...templateStart('onyx'),
    id: 'demo-mpingo',
    ...couplePhotos('mpingo', '3'),
    galleryImages: coupleGallery('mpingo', undefined, undefined, undefined, undefined),
    showRegistry: true,
    title: 'Mpingo Real Demo: Yolanda & Dércio',
    brideName: 'Yolanda',
    groomName: 'Dércio',
    eventDate: '2027-02-13T18:00:00.000Z',
    location: 'Costa do Sol, Maputo',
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
      { id: 'a1', type: 'MPESA', accountHolder: 'Yolanda Sitoe', accountNumber: '840000000' },
      { id: 'a2', type: 'EMOLA', accountHolder: 'Yolanda Sitoe', accountNumber: '860000000' },
    ],
  } as Invitation,

  "demo-marfim": {
    ...DEMO_BASE,
    ...templateStart('marfim'),
    id: 'demo-marfim',
    ...couplePhotos('marfim', 'historia'),
    galleryImages: coupleGallery('marfim', undefined, undefined, undefined),
    showSeating: true,
    title: 'Marfim Floral Demo: Helena & Tomás',
    brideName: 'Helena',
    groomName: 'Tomás',
    eventDate: '2027-10-09T09:00:00.000Z',
    location: 'Maputo',
    storyContent: 'Conhecemo-nos num casamento de amigos, a dividir a mesma mesa. Entre conversas e gargalhadas, percebemos que queríamos continuar a partilhar a mesa — e a vida.',
    programItems: [
      { id: '1', time: '09:00', title: 'Cerimónia Civil', location: 'Conservatória do Registo Civil', directions: 'Na avenida principal, perto do mercado' },
      { id: '2', time: '13:00', title: 'Cerimónia Religiosa', location: 'Igreja da Paróquia', directions: 'Ao lado da escola primária' },
      { id: '3', time: '15:00', title: 'Copo d\'Água', location: 'Salão de Festas', directions: 'Entrada pela rua lateral, há estacionamento' }
    ],
    // Not on the invitation: the landing page draws its gift list row from it (FeatureJourney).
    registryAccounts: [
      { id: 'a1', type: 'MPESA', accountHolder: 'Helena Sitoe', accountNumber: '840000000' },
    ],
  } as Invitation,

  "demo-revista": {
    ...DEMO_BASE,
    ...templateStart('revista'),
    id: 'demo-revista',
    title: 'Revista Demo: Naira & Ivan',
    brideName: 'Naira',
    groomName: 'Ivan',
    eventDate: '2027-05-22T15:00:00.000Z',
    location: 'Marginal de Maputo',
    ...couplePhotos('revista', 'historia'),
    splashFocus: '50% 62%',
    galleryImages: coupleGallery('revista', undefined, undefined, undefined, undefined),
    storyContent: 'Um elevador avariado, vinte minutos de conversa e um café que ficou por beber. Três anos depois, continuamos a rir-nos das mesmas coisas.',
    programItems: [
      { id: '1', time: '15:00', title: 'Cerimónia', location: 'Jardim da Marginal' },
      { id: '2', time: '17:00', title: 'Cocktail ao Pôr do Sol', location: 'Terraço' },
      { id: '3', time: '19:30', title: 'Jantar e Festa', location: 'Sala Principal' }
    ],
  } as Invitation,

  "demo-portas-do-jardim": {
    ...DEMO_BASE,
    ...templateStart('portas-do-jardim'),
    id: 'demo-portas-do-jardim',
    ...couplePhotos('portas', 'historia'),
    galleryImages: [],
    title: 'Portas do Jardim Demo: Lurdes & Amílcar',
    brideName: 'Lurdes',
    groomName: 'Amílcar',
    brideMother: 'Graça Muianga',
    brideFather: 'Alberto Muianga',
    groomMother: 'Fátima Nhaca',
    groomFather: 'Jorge Nhaca',
    eventDate: '2027-09-04T10:00:00.000Z',
    location: 'Namaacha',
    showGallery: false, // the day itself is what this one shows
    programItems: [
      { id: '1', time: '10:00', title: 'Cerimónia Religiosa', location: 'Capela do Jardim', directions: 'Entrada pelo portão verde' },
      { id: '2', time: '12:00', title: 'Sessão de Fotos', location: 'Alameda das Árvores' },
      { id: '3', time: '13:00', title: 'Almoço', location: 'Tenda do Relvado', directions: 'Cinco minutos a pé da capela' },
      { id: '4', time: '16:00', title: 'Música e Dança', location: 'Relvado' }
    ],
  } as Invitation,

  "demo-album": {
    ...DEMO_BASE,
    ...templateStart('album'),
    id: 'demo-album',
    title: 'Álbum Demo: Célia & Nuno',
    brideName: 'Célia',
    groomName: 'Nuno',
    eventDate: '2027-07-17T14:00:00.000Z',
    location: 'Bilene',
    ...couplePhotos('album', '4'),
    galleryImages: coupleGallery('album', 'Debaixo da nossa árvore', 'Só nós dois', 'O dia do sim', 'Pose de casados'),
    programItems: [
      { id: '1', time: '14:00', title: 'Cerimónia', location: 'À Beira da Lagoa' },
      { id: '2', time: '16:00', title: 'Copo d\'Água', location: 'Casa da Praia' }
    ],
  } as Invitation,

  "demo-vitana-casamentos": {
    ...DEMO_BASE,
    ...templateStart('vitana-casamentos'),
    id: 'demo-vitana-casamentos',
    title: 'Vitana Casamentos Demo: Tânia & Celso',
    brideName: 'Tânia',
    groomName: 'Celso',
    eventDate: '2027-11-20T11:00:00.000Z',
    location: 'Matola',
    ...couplePhotos('vitana', 'historia'),
    galleryImages: coupleGallery('vitana', undefined, undefined, undefined, undefined),
    storyContent: 'Tudo começou num chapa para a Matola, com um botão solto e uma agulha emprestada. O botão ficou preso, e nós também. Sete anos depois, continuamos na mesma linha.',
    programItems: [
      { id: '1', time: '11:00', title: 'Cerimónia Religiosa', location: 'Paróquia da Matola' },
      { id: '2', time: '13:30', title: 'Almoço', location: 'Quinta das Mangueiras', directions: 'Dez minutos de carro da igreja' },
      { id: '3', time: '16:00', title: 'Bolo e Marrabenta', location: 'Jardim da Quinta' }
    ],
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
      programItems: [
        { id: '1', time: '14:00', title: 'Capítulo 1: A Chegada', location: 'Debaixo da Mangueira' },
        { id: '2', time: '15:00', title: 'Capítulo 2: Jogos e Música', location: 'Relvado' },
        { id: '3', time: '16:30', title: 'Capítulo 3: O Bolo', location: 'Mesa Grande' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/livro/denzel.jpg`, caption: 'O herói da história' },
        { url: `${DEMO_ART}/livro/contos.jpg`, caption: 'O coelho e o cágado, outra vez' },
        { url: `${DEMO_ART}/livro/bolo.jpg`, caption: 'E chegou a festa' },
      ],
    },
  ),

  "demo-vitana-aniversarios": birthdayDemo(
    { honoreeName: 'Nádia Zandamela', honoreePronoun: 'ela', honoreeAge: 30, honoreeRelation: 'proprio', templateId: 'vitana-aniversarios' },
    {
      id: 'demo-vitana-aniversarios',
      title: 'Vitana Aniversários Demo: Nádia',
      eventDate: '2027-10-23T16:00:00.000Z',
      location: 'Triunfo, Maputo',
      splashImage: `${DEMO_ART}/aniversariante.jpg`,
      programItems: [
        { id: '1', time: '16:00', title: 'Chegada e Petiscos', location: 'Varanda da Casa', directions: 'Chamuças, rissóis e badjias' },
        { id: '2', time: '18:00', title: 'Jantar', location: 'Quintal', directions: 'Matapa e frango à zambeziana' },
        { id: '3', time: '20:00', title: 'Bolo e Parabéns', location: 'Debaixo da Acácia' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/chamucas.jpg`, caption: 'As chamuças acabam sempre primeiro' },
        { url: `${DEMO_ART}/bolo-velas.jpg`, caption: 'O bolo do ano passado' },
        { url: `${DEMO_ART}/baloes.jpg`, caption: 'E ainda sobraram balões' },
      ],
    },
  ),

  "demo-otaku": birthdayDemo(
    { honoreeName: 'Yuran Sitoe', honoreePronoun: 'ele', honoreeAge: 18, honoreeRelation: 'proprio', templateId: 'otaku' },
    {
      id: 'demo-otaku',
      title: 'Otaku Demo: Yuran',
      eventDate: '2027-09-25T15:00:00.000Z',
      location: 'Polana Caniço, Maputo',
      splashImage: `${DEMO_ART}/otaku/heroi.jpg`,
      splashFocus: '50% 52%',
      programItems: [
        { id: '1', time: '15:00', title: 'Chegada dos Companheiros', location: 'Quintal da Família Sitoe' },
        { id: '2', time: '16:00', title: 'Torneio de Jogos', location: 'Sala Grande', directions: 'Da consola ao ntxuva' },
        { id: '3', time: '19:00', title: 'Bolo e Parabéns', location: 'Terraço' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/otaku/badjia.jpg`, caption: 'A última badjia' },
        { url: `${DEMO_ART}/otaku/chapa.jpg`, caption: 'O chapa não espera!' },
        { url: `${DEMO_ART}/otaku/salto.jpg`, caption: 'Fim das aulas!' },
        { url: `${DEMO_ART}/otaku/bolo.jpg`, caption: 'O grande final' },
      ],
    },
  ),

  "demo-futebol": birthdayDemo(
    { honoreeName: 'Ivandro Macamo', honoreePronoun: 'ele', honoreeAge: 8, honoreeRelation: 'filho', hostsLine: 'Os pais do Ivandro', templateId: 'futebol' },
    {
      id: 'demo-futebol',
      title: 'Futebol Demo: Ivandro',
      eventDate: '2027-07-24T14:30:00.000Z',
      location: 'Costa do Sol, Maputo',
      splashImage: `${DEMO_ART}/futebol/craque.jpg`,
      splashFocus: '50% 45%',
      programItems: [
        { id: '1', time: '14:30', title: 'Chegada e Aquecimento', location: 'Campo da Costa do Sol' },
        { id: '2', time: '15:00', title: 'O Grande Jogo', location: 'Relvado Principal' },
        { id: '3', time: '16:30', title: 'Bolo e Parabéns', location: 'Debaixo das Casuarinas' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/futebol/chuteiras.jpg`, caption: 'As chuteiras novas' },
        { url: `${DEMO_ART}/futebol/golo.jpg`, caption: 'O golo de domingo' },
        { url: `${DEMO_ART}/futebol/taca.jpg`, caption: 'A taça do bairro' },
        { url: `${DEMO_ART}/futebol/xingufo.jpg`, caption: 'O primeiro xingufo' },
      ],
    },
  ),

  "demo-boneca": birthdayDemo(
    { honoreeName: 'Kiara Nhantumbo', honoreePronoun: 'ela', honoreeAge: 7, honoreeRelation: 'filho', hostsLine: 'Os pais da Kiara', templateId: 'boneca' },
    {
      id: 'demo-boneca',
      title: 'Boneca Demo: Kiara',
      eventDate: '2027-08-21T15:00:00.000Z',
      location: 'Sommerschield, Maputo',
      splashImage: `${DEMO_ART}/boneca/kiara.jpg`,
      splashFocus: '50% 42%',
      programItems: [
        { id: '1', time: '15:00', title: 'Chegada e Lanche', location: 'Casa da Avó Lina' },
        { id: '2', time: '16:00', title: 'Desfile de Capulanas', location: 'Jardim' },
        { id: '3', time: '17:30', title: 'Bolo e Parabéns', location: 'Varanda' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/boneca/oculos.jpg`, caption: 'Pronta para o desfile' },
        { url: `${DEMO_ART}/boneca/pano.jpg`, caption: 'A boneca que a avó fez' },
        { url: `${DEMO_ART}/boneca/bolo.jpg`, caption: 'O bolo que ela escolheu' },
        { url: `${DEMO_ART}/boneca/baloes.jpg`, caption: 'Tudo cor-de-rosa' },
      ],
    },
  ),

  "demo-safari": birthdayDemo(
    { honoreeName: 'Milton Cumbe', honoreePronoun: 'ele', honoreeAge: 5, honoreeRelation: 'filho', hostsLine: 'Os pais do Milton', templateId: 'safari' },
    {
      id: 'demo-safari',
      title: 'Safari Demo: Milton',
      eventDate: '2027-06-12T14:00:00.000Z',
      location: 'Bairro Triunfo, Maputo',
      splashImage: `${DEMO_ART}/safari/milton.jpg`,
      splashFocus: '50% 40%',
      programItems: [
        { id: '1', time: '14:00', title: 'Chegada dos Exploradores', location: 'Jardim da Família Cumbe' },
        { id: '2', time: '15:00', title: 'Caça às Pegadas', location: 'Relvado' },
        { id: '3', time: '16:30', title: 'Bolo e Parabéns', location: 'Debaixo da Mangueira' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/safari/leao.jpg`, caption: 'O rei da Gorongosa' },
        { url: `${DEMO_ART}/safari/elefante.jpg`, caption: 'Banho no rio Save' },
        { url: `${DEMO_ART}/safari/girafa.jpg`, caption: 'A alta do Zinave' },
        { url: `${DEMO_ART}/safari/zebra.jpg`, caption: 'De pijama' },
      ],
    },
  ),

  "demo-disco-de-ouro": birthdayDemo(
    { honoreeName: 'Sandra Cossa', honoreePronoun: 'ela', honoreeAge: 40, honoreeRelation: 'proprio', templateId: 'disco-de-ouro' },
    {
      id: 'demo-disco-de-ouro',
      title: 'Disco de Ouro Demo: Sandra',
      eventDate: '2027-10-30T18:00:00.000Z',
      location: 'Baixa, Maputo',
      splashImage: `${DEMO_ART}/disco/sandra.jpg`,
      splashFocus: '50% 38%',
      programItems: [
        { id: '1', time: '18:00', title: 'Chegada e Petiscos', location: 'Terraço do Prédio Azul' },
        { id: '2', time: '19:30', title: 'Jantar', location: 'Sala Grande' },
        { id: '3', time: '21:00', title: 'Bolo e Parabéns', location: 'Terraço' },
        { id: '4', time: '21:30', title: 'Marrabenta e Pista Aberta', location: 'Sala Grande' },
      ],
      showGallery: true,
      galleryImages: [
        { url: `${DEMO_ART}/disco/pista.jpg`, caption: 'Marrabenta até tarde' },
        { url: `${DEMO_ART}/disco/timbila.jpg`, caption: 'Timbila em Zavala' },
        { url: `${DEMO_ART}/disco/cassete.jpg`, caption: 'Gravada da rádio' },
        { url: `${DEMO_ART}/disco/radio.jpg`, caption: 'O rádio da avó' },
      ],
    },
  ),

  "demo-nossa-capulana": {
    ...DEMO_BASE,
    ...templateStart('nossa-capulana'),
    id: 'demo-nossa-capulana',
    title: 'Capulana Demo: Amélia & Nélio',
    brideName: 'Amélia',
    groomName: 'Nélio',
    eventDate: '2027-08-28T10:00:00.000Z',
    location: 'Ilha de Moçambique',
    ...couplePhotos('capulana', 'historia'),
    galleryImages: coupleGallery('capulana', 'Dividida ao meio', undefined, 'Alianças prontas', undefined),
    storyContent: 'Ela procurava um pano no mercado e ele já o tinha na mão. Discutiram o preço, dividiram a capulana ao meio e nunca mais se largaram.',
    programItems: [
      { id: '1', time: '10:00', title: 'Cerimónia Religiosa', location: 'Igreja da Misericórdia' },
      { id: '2', time: '12:30', title: 'Almoço em Família', location: 'Quintal da Tia Zaina', directions: 'Cinco minutos a pé da igreja' },
      { id: '3', time: '16:00', title: 'Tufo e Dança', location: 'Praia da Ponta' }
    ],
  } as Invitation,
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

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A demo with its date at least 30 days away, so the showcase never celebrates
 * a day gone by. Moved on by 52 weeks at a time, which keeps the day of the
 * week (a Saturday wedding stays on a Saturday), and its RSVP deadline with it.
 * Ask for it per request, never once per process: it depends on today.
 */
export function upcomingDemo(demo: Invitation, now: Date = new Date()): Invitation {
  if (!demo.eventDate) return demo;
  const step = 52 * 7 * DAY_MS;
  const short = now.getTime() + 30 * DAY_MS - new Date(demo.eventDate).getTime();
  if (short <= 0) return demo;
  const moved = (date: string) => new Date(new Date(date).getTime() + Math.ceil(short / step) * step).toISOString();
  return {
    ...demo,
    eventDate: moved(demo.eventDate),
    ...(demo.rsvpDeadlineDate ? { rsvpDeadlineDate: moved(demo.rsvpDeadlineDate) } : {}),
  };
}

/** The demo at `slug` as shown today (upcomingDemo()), or null when there's none. */
export function getDemoInvitation(slug: string, now?: Date): Invitation | null {
  return Object.hasOwn(DEMO_INVITATIONS, slug) ? upcomingDemo(DEMO_INVITATIONS[slug], now) : null;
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
