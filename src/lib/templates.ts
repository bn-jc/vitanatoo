import type { TemplatePattern } from './templatePatterns';
import type { InviteLayout } from './layouts';
import type { InvitationType } from './invitation-types';
import type { Invitation } from './invitation-model';

/** Ornament drawn over the page: watercolour flowers in the corners
 * (src/components/invite/FloralCorners.tsx) or balloons floating at the
 * sides (FloatingBalloons.tsx, for birthdays). */
export type TemplateDecoration = 'flowers' | 'balloons' | 'none';

export type Category = 'Clássico' | 'Moderno' | 'Minimalista' | 'Dark' | 'Vintage';

export const CATEGORIES: Category[] = ['Clássico', 'Moderno', 'Minimalista', 'Dark', 'Vintage'];

/**
 * What a template switches on besides its look, copied into the invitation
 * when the template is picked (src/lib/template-setup.ts), so the owner sees
 * it as their own settings and can change any of it afterwards.
 */
export interface TemplateSetup {
  splashStyle: 'envelope' | 'clean' | 'hero' | 'gatefold' | 'seal' | 'knot' | 'candle' | 'slash' | 'penalty' | 'bow' | 'binoculars' | 'wrap' | 'record';
  /** The cover photo, sharp and full-screen, for a moment once the cover opens. */
  splashReveal?: boolean;
  galleryLayout: 'grid' | 'carousel' | 'masonry' | 'stacked' | 'plates' | 'string' | 'panels' | 'stickers' | 'booth' | 'fieldnotes' | 'patchwork' | 'sleeves';
  programStyle: 'list' | 'timeline';
}

/**
 * What an invitation starts with on a template beyond its look and `setup`:
 * the options its demo shows off and words that suit it, true for anyone, so
 * the invitation is good before the owner changes a thing. Copied in like
 * `setup` (src/lib/template-setup.ts), never read when an invitation is
 * drawn, so any template may have one without touching live invitations.
 */
export interface TemplateStarter {
  options?: Partial<Pick<Invitation, 'splashStyle' | 'galleryLayout' | 'askAttendingCount' | 'askCompanionNames' | 'showSeatMap' | 'openTheme' | 'openingNames' | 'inviteImageStyle' | 'rsvpCardStyle' | 'rsvpCardTheme' | 'decoration' | 'layout'>>;
  words?: Partial<Pick<Invitation, StarterWord>>;
  /** Only on a new invitation: a later change of template never hides or replaces what the owner has. */
  fresh?: Partial<Pick<Invitation, 'showStory' | 'showCountdown' | 'programItems' | 'splashImage'>>;
}

/** The texts a template may bring (TemplateStarter.words). */
export const STARTER_WORDS = ['splashIntro', 'splashButton', 'coupleTitle', 'coupleSubtitle', 'message', 'storyTitle', 'storyContent', 'programTitle', 'programNote', 'galleryTitle', 'rsvpTitle', 'verseText', 'verseRef', 'dressCode', 'coupleNote', 'closingText'] as const;
export type StarterWord = typeof STARTER_WORDS[number];

export interface Template {
  id: string;
  name: string;
  /** What sets it apart, one short line for the pickers and galleries. */
  about?: string;
  /** The invitation type it's designed for; unset = a wedding (every
   * template made before types existed). See templatesFor(). */
  forType?: InvitationType;
  category: Category;
  tag?: string;
  /**
   * No longer offered: left out of every picker, gallery and demo
   * (templatesFor()), but still drawn exactly as before for the invitations
   * that already use it (getTemplate()). Never delete a template instead.
   */
  retired?: boolean;
  colors: {
    primary: string;
    secondary: string;
    bg: string;
    card: string;
    text: string;
    muted: string;
    accent?: string;
    /** The team's own colour, kept as picked in both themes (`shirtColour()`, `boldColour()`). */
    team?: string;
    /** Text on the primary colour (its buttons): set when white doesn't read on it. Unset = white. */
    onPrimary?: string;
    /** Text on the primary colour where every older template has white (the clean cover's button, the timeline's last dot). Unset = white. */
    onFill?: string;
    /** The cover's background. Unset = the neutral near-black (dark) or cream (light) every older template has. */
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
  };
  /**
   * Its own palette for a guest who switches a Dark template to light
   * (resolveInviteColors), instead of plain white and black with the dark
   * accent, which a bright gold can't survive. Unset on every template made
   * before it, which keep the plain one.
   */
  lightColors?: Partial<Template['colors']>;
  /**
   * The same for a guest who switches a light template to dark, instead of
   * the plain near-black, which its deep colours can't survive. Unset on
   * every template made before it, which keep the plain one.
   */
  darkColors?: Partial<Template['colors']>;
  /**
   * Corrections, per theme, only for invitations with an `openTheme` of their
   * own (new ones on a template whose starter sets it): how an older template
   * gets readable colours without touching the live invitations on it.
   */
  openThemeColors?: Partial<Record<'light' | 'dark', Partial<Template['colors']>>>;
  /** The page itself is a pale (or, in the dark, a deep) version of the main colour, and follows it when the owner picks another. */
  tintedPage?: boolean;
  /** The theme the invitation opens in whatever the guest's device says (they can still switch). Unset = follow the device. */
  defaultTheme?: 'light' | 'dark';
  fonts: {
    heading: string;
    body: string;
  };
  styles: {
    photoShape: 'arch' | 'diamond' | 'circle' | 'square' | 'polaroid' | 'squircle' | 'heart';
    layout: InviteLayout;
    borderStyle: 'none' | 'thin' | 'ornate';
    specialEffect?: 'petals' | 'confetti' | 'balloons' | 'none';
    /** Faint decorative background tile, drawn in the invitation's colors
     * (see templatePatterns.ts). */
    pattern?: TemplatePattern;
    /** Watercolour bouquets in the corners, or balloons at the sides. */
    decoration?: TemplateDecoration;
    /** The cover (splash style) an invitation gets when it picks this template: unset = the invitation's own choice stays. */
    splash?: 'regal';
    /** What the RSVP countdown throws out of a number each time it ticks. Unset = nothing (the plain flip every older template has). */
    countdownTick?: 'sparkles';
  };
  /**
   * The features it's built around: its cover, gallery, programme and date
   * styles. Unset on every template made before it, which leave the
   * invitation's own settings alone.
   */
  setup?: TemplateSetup;
  starter?: TemplateStarter;
}

export const TEMPLATES: Template[] = [
  {
    id: 'vitana',
    retired: true,
    name: 'Polana Dourada',
    category: 'Moderno',
    tag: 'Assinatura',
    colors: {
      primary: '#A9784B', // Honey Gold
      secondary: '#D9A566', // Warm Caramel
      bg: '#FBF7F2', // Warm Ivory
      card: '#FFFFFF',
      text: '#211B15', // Rich Espresso
      muted: '#8A7A68', // Warm Taupe
      accent: '#F0E4D0' // Soft Sand
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'classic',
      borderStyle: 'thin',
      specialEffect: 'petals'
    }
  },
  {
    id: 'onyx',
    name: 'Mpingo Real',
    about: 'Gala em preto e dourado: a vossa foto na capa, galeria em mosaico e lista de presentes.',
    category: 'Dark',
    tag: 'Premium',
    colors: {
      primary: '#D4AF37',
      secondary: '#B8860B',
      bg: '#0A0A0A',
      card: '#141414',
      text: '#FFFFFF',
      muted: '#A0A0A0',
      accent: '#332900'
    },
    openThemeColors: {
      dark: { onPrimary: '#1F1700', onFill: '#1F1700' },
      light: { primary: '#7D5F0E', secondary: '#8A6410' }
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'diamond',
      layout: 'classic',
      borderStyle: 'ornate',
      specialEffect: 'none'
    },
    starter: {
      options: { splashStyle: 'hero', galleryLayout: 'masonry', rsvpCardTheme: 'dark', openTheme: 'dark', openingNames: true },
      words: { message: 'Uma promessa, um brinde e as pessoas de quem mais gostamos. Vistam-se a rigor e venham celebrar connosco.', coupleTitle: 'Dois Destinos, Uma Coroa', coupleSubtitle: 'Onde a elegância encontra a eternidade' },
      fresh: { showStory: false }
    }
  },
  {
    id: 'bazaruto',
    retired: true,
    name: 'Bazaruto Sol',
    category: 'Moderno',
    tag: 'Solar',
    colors: {
      primary: '#DC5A2E', // Vivid Terracotta
      secondary: '#0E7C82', // Deep Marine Teal
      bg: '#FDFAF4', // Sands of Bazaruto
      card: '#FFFFFF',
      text: '#17232D', // Deep Navy
      muted: '#5D7183', // Ocean Slate
      accent: '#F4CE8E'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'polaroid',
      layout: 'classic',
      borderStyle: 'none',
      specialEffect: 'confetti'
    }
  },
  {
    id: 'sakura',
    retired: true,
    name: 'Jacarandá',
    category: 'Clássico',
    colors: {
      primary: '#C77B8F', // Elegant Dusty Sakura Rose
      secondary: '#E29AAE', // Soft Blush Pink
      bg: '#FBF5F6', // Mist White with pink undertone
      card: '#FFFFFF',
      text: '#2A1F24', // Deep plum charcoal
      muted: '#8C7176', // Muted mauve/stone
      accent: '#F3D9E0'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'heart',
      layout: 'classic',
      borderStyle: 'thin',
      specialEffect: 'petals'
    }
  },
  {
    id: 'minimal',
    retired: true,
    name: 'Makonde',
    category: 'Minimalista',
    colors: {
      primary: '#20242A', // Nordic Graphite
      secondary: '#5B6169', // Warm Granite Gray
      bg: '#F7F7F5', // Warm Glacial White
      card: '#FFFFFF',
      text: '#14161A', // Deep Slate Black
      muted: '#8D9198', // Cool Mist Gray
      accent: '#DAD6CE' // Warm Stone
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'square',
      layout: 'classic',
      borderStyle: 'none',
      specialEffect: 'none'
    }
  },
  {
    id: 'emerald',
    retired: true,
    name: 'Gorongosa',
    category: 'Vintage',
    colors: {
      primary: '#2F5A42', // Deep Bottle Green
      secondary: '#8CAE93', // Soft Sage
      bg: '#F6F8F5', // Fresh Garden Dew White
      card: '#FFFFFF',
      text: '#16261C', // Rich Spruce Black
      muted: '#5C7A64', // Forest Moss Green
      accent: '#DCEBDD'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'squircle',
      layout: 'classic',
      borderStyle: 'ornate',
      specialEffect: 'petals'
    }
  },
  {
    id: 'tofo',
    retired: true,
    name: 'Tofo Azul',
    category: 'Moderno',
    tag: 'Fresco',
    colors: {
      primary: '#0B6B8C', // Deep Crystalline Turquoise
      secondary: '#6FB8D1', // Lagoon Sky Blue
      bg: '#F3FAFB', // Sea Foam White
      card: '#FFFFFF',
      text: '#0A2530', // Deep Marine Abyssal Navy
      muted: '#4A8CA8', // Warm Ocean Azure
      accent: '#CDE8EF'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'circle',
      layout: 'classic',
      borderStyle: 'none',
      specialEffect: 'confetti'
    }
  },
  {
    id: 'capulana',
    retired: true,
    name: 'Capulana Viva',
    category: 'Moderno',
    tag: 'Moçambique',
    colors: {
      primary: '#B8452A', // Terracotta Red
      secondary: '#E0A526', // Saffron
      bg: '#FBF4E8', // Warm Cream
      card: '#FFFFFF',
      text: '#2A1810', // Deep Cocoa
      muted: '#8A6A55', // Clay
      accent: '#F3DDB8' // Sand
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'diamond',
      layout: 'classic',
      borderStyle: 'ornate',
      specialEffect: 'confetti',
      pattern: 'capulana'
    }
  },
  {
    id: 'marfim',
    name: 'Marfim Floral',
    about: 'Um selo de cera para quebrar, um versículo e flores em aguarela.',
    category: 'Clássico',
    tag: 'Floral',
    colors: {
      primary: '#8C7240', // Antique Gold
      secondary: '#8FA27F', // Sage Leaf
      bg: '#FDFBF5', // Ivory Paper
      card: '#FFFFFF',
      text: '#3F3A26', // Deep Olive
      muted: '#7D7660', // Olive Taupe
      accent: '#EFE6D2' // Cream Petal
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'classic',
      borderStyle: 'thin',
      specialEffect: 'none',
      decoration: 'flowers'
    },
    starter: {
      options: { splashStyle: 'seal', askAttendingCount: true, askCompanionNames: true, showSeatMap: true, openingNames: true },
      words: {
        splashButton: 'Quebrar o Selo',
        message: 'Com o coração cheio de gratidão, pedimos a vossa companhia no dia em que prometemos cuidar um do outro para sempre.',
        verseText: 'Tudo crê, tudo espera, tudo suporta.',
        verseRef: '1 Cor 13:7',
        coupleTitle: 'Escolhemos Dizer "Sim"',
        coupleSubtitle: 'A vossa presença tornará este momento ainda mais especial',
        storyTitle: 'Como Tudo Começou',
        storyContent: 'Entre conversas e gargalhadas, percebemos que queríamos partilhar a mesa, a casa e a vida. Agora queremos partilhar este dia convosco.'
      }
    }
  },
  {
    // Built around the photographs: the editorial layout's full-screen cover,
    // like a magazine's, and a gallery to swipe through. Near-white paper and
    // ink, one wine red.
    id: 'revista',
    name: 'Revista',
    about: 'Uma revista do princípio ao fim: capa com os vossos nomes, a história em reportagem e um cupão de resposta.',
    category: 'Minimalista',
    tag: 'Fotografia',
    colors: {
      primary: '#8E2F3C', // Wine
      secondary: '#8F5F46', // Clay
      bg: '#FAF8F6', // Coated Paper
      card: '#FFFFFF',
      text: '#1B1718', // Ink
      muted: '#6A6062',
      accent: '#EDE3DE'
    },
    darkColors: {
      primary: '#E0909B', // Rosé
      secondary: '#D3A78E',
      bg: '#1B1718',
      card: '#262021',
      text: '#FAF6F4',
      muted: '#BFB3B2',
      accent: '#3A2F31',
      onPrimary: '#2A1216',
      onFill: '#2A1216',
      splash: '#1B1718'
    },
    fonts: {
      heading: 'Bodoni Moda',
      body: 'Archivo'
    },
    styles: {
      photoShape: 'square',
      layout: 'magazine',
      borderStyle: 'none',
      specialEffect: 'none'
    },
    setup: { splashStyle: 'clean', galleryLayout: 'carousel', programStyle: 'list' },
    starter: {
      options: { rsvpCardStyle: 'photo' },
      words: {
        message: 'Guardem esta data. O resto contamos ao vivo, com música, mesa posta e toda a gente de quem gostamos.',
        coupleTitle: 'Edição Única',
        coupleSubtitle: 'Dois nomes na mesma capa, para a vida toda',
        storyTitle: 'A Nossa História',
        storyContent: 'Há histórias que começam sem ninguém dar por isso. A nossa começou assim, devagar, e foi crescendo até ao dia em que dissemos: é para a vida toda.\nFalta a página mais bonita, e queremos escrevê-la convosco.',
        galleryTitle: 'O Ensaio',
        programTitle: 'O Programa',
        rsvpTitle: 'Contamos convosco?',
        dressCode: 'Formal'
      }
    }
  },
  {
    // A printed invitation in a garden: two doors that slide apart onto the
    // card layout, the day as a timeline, flowers and falling petals.
    id: 'portas-do-jardim',
    name: 'Portas do Jardim',
    about: 'Duas portas abrem-se para um convite em cartão, com pétalas a cair e o dia numa linha do tempo.',
    category: 'Vintage',
    tag: 'Jardim',
    colors: {
      primary: '#3F6549', // Garden Green
      secondary: '#955840', // Terracotta Pot
      bg: '#F7F8F2', // Morning Light
      card: '#FFFFFF',
      text: '#1F2C22', // Hedge
      muted: '#5B6A5D',
      accent: '#E1EADB'
    },
    darkColors: {
      primary: '#8FBF9A', // Lit Leaf
      secondary: '#DDA189',
      bg: '#17201A', // Garden at Night
      card: '#202B23',
      text: '#F3F6EE',
      muted: '#B0BFB0',
      accent: '#2D3B31',
      onPrimary: '#14251A',
      onFill: '#14251A',
      splash: '#17201A'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'circle',
      layout: 'card',
      borderStyle: 'ornate',
      specialEffect: 'petals',
      decoration: 'flowers'
    },
    setup: { splashStyle: 'gatefold', galleryLayout: 'grid', programStyle: 'timeline' },
    starter: {
      options: { inviteImageStyle: 'seal' },
      words: {
        message: 'O que plantámos a dois dá flor neste dia, e queremos colhê-la rodeados das nossas famílias e amigos.',
        coupleTitle: 'Um Amor em Flor',
        coupleSubtitle: 'Venham florescer connosco',
        programTitle: 'O Nosso Dia',
        programNote: 'Cheguem uns minutos antes, para vivermos juntos cada momento.',
        galleryTitle: 'No Jardim',
        rsvpTitle: 'Confirme a sua presença'
      },
      fresh: { showStory: false }
    }
  },
  {
    // A photo album: the envelope opens onto the cover photo, then instant
    // photos, and a pile of them in the gallery.
    id: 'album',
    name: 'Álbum',
    about: 'O envelope abre para a vossa foto; depois, fotos instantâneas e o dia marcado no calendário.',
    category: 'Vintage',
    tag: 'Memórias',
    colors: {
      primary: '#2F5876', // Ink Blue
      secondary: '#9C5227', // Leather Corner
      bg: '#F4F1EA', // Album Page
      card: '#FFFFFF',
      text: '#22303A',
      muted: '#5C6870',
      accent: '#DEE6EA'
    },
    darkColors: {
      primary: '#8DB9D6', // Washed Blue
      secondary: '#DFA077',
      bg: '#19222A',
      card: '#222D37',
      text: '#F5F2EA',
      muted: '#B3BEC6',
      accent: '#2F3D49',
      onPrimary: '#12222E',
      onFill: '#12222E',
      splash: '#19222A'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'polaroid',
      layout: 'classic',
      borderStyle: 'none',
      specialEffect: 'none'
    },
    setup: { splashStyle: 'envelope', splashReveal: true, galleryLayout: 'stacked', programStyle: 'list' },
    starter: {
      options: { openingNames: true },
      words: {
        message: 'Guardámos um lugar para vocês nas fotografias deste dia. Tragam o vosso melhor sorriso.',
        coupleTitle: 'Uma Fotografia de Cada Vez',
        coupleSubtitle: 'E a próxima é convosco',
        programTitle: 'O Grande Dia',
        galleryTitle: 'O Nosso Álbum',
        rsvpTitle: 'Confirme a sua presença',
        coupleNote: 'Faltam as fotografias mais importantes: as que vamos tirar convosco.'
      },
      fresh: { showStory: false }
    }
  },
  {
    // Vitana's own wedding template, in the brand's colours (globals.css,
    // .mkt-root: one crimson, white paper, ink). "Dar o nó": a crimson thread
    // the guest ties into a heart between the names, that then runs through the
    // whole page (layout 'thread') with the photos hanging from it.
    id: 'vitana-casamentos',
    name: 'Vitana Casamentos',
    about: 'Dêem o nó: um fio carmim ata-se num coração entre os vossos nomes e percorre o convite até ao fim.',
    category: 'Moderno',
    tag: 'Vitana',
    colors: {
      primary: '#CA1640', // Vitana Crimson
      secondary: '#8F1130', // Wound Thread
      bg: '#FFFFFF',
      card: '#FDF3F5', // Blush Paper
      text: '#16171D', // Ink
      muted: '#5F6474',
      accent: '#F9DCE3',
      splash: '#FFFFFF'
    },
    darkColors: {
      primary: '#F5708F', // Vitana Crimson, lit
      secondary: '#F7A3B6',
      bg: '#0D0E12',
      card: '#191A1F',
      text: '#F5F5F5',
      muted: '#A9ABB5',
      accent: '#3A1822',
      onPrimary: '#2B0812',
      onFill: '#2B0812',
      splash: '#0D0E12'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'squircle',
      layout: 'thread',
      borderStyle: 'none',
      specialEffect: 'none'
    },
    setup: { splashStyle: 'knot', galleryLayout: 'string', programStyle: 'list' },
    starter: {
      words: {
        splashButton: 'Dar o nó',
        message: 'Queremos viver este dia com quem nos viu chegar até aqui. Venham, que a festa também é vossa.',
        coupleTitle: 'Vamos Dar o Nó',
        coupleSubtitle: 'Duas pontas, um só fio',
        storyTitle: 'O Fio da História',
        storyContent: 'Olhando para trás, parece que houve sempre um fio a aproximar-nos.\nFomos puxando, cada um do seu lado, até ficarmos lado a lado. Agora só falta o nó.',
        programTitle: 'O Programa do Dia',
        galleryTitle: 'Os Nossos Momentos',
        rsvpTitle: 'Podemos contar consigo?'
      },
      // The calendar already counts the days.
      fresh: { showCountdown: false }
    }
  },
  {
    // The first birthday template, in the spirit of the gift page made for
    // Ayla's first birthday: light sky blue with a warm yellow, round photo,
    // confetti.
    id: 'festa',
    name: 'Festa',
    about: 'Azul e amarelo, com balões, a foto redonda e confetes.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Aniversário',
    colors: {
      primary: '#2F64A0', // Party Blue
      secondary: '#E0A526', // Candle Yellow
      bg: '#F6F9FD', // Sky Paper
      card: '#FFFFFF',
      text: '#1E2A38', // Ink Navy
      muted: '#556375', // Slate
      accent: '#E2ECF8' // Balloon Blue
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'circle',
      layout: 'classic',
      borderStyle: 'thin',
      specialEffect: 'confetti'
    },
    // New ones only: the name in plain sight on the cover, balloons, and the
    // photo full-screen as it opens (plain blue until there is one).
    starter: { options: { splashStyle: 'clean', decoration: 'balloons', layout: 'editorial' } }
  },
  {
    // After the hand-made ayla.vitana.rsvp: a party at night, gold, coral and
    // teal balloons over deep navy.
    id: 'noite-de-festa',
    name: 'Noite de Festa',
    about: 'Festa à noite, com balões a flutuar dos lados.',
    forType: 'birthday',
    category: 'Dark',
    tag: 'Aniversário',
    colors: {
      primary: '#FFD166', // Ribbon Gold
      secondary: '#FF6B6B', // Gift Coral
      bg: '#101426', // Party Night
      card: '#1C2743', // Midnight Card
      text: '#FFFFFF',
      muted: '#A7AEC2', // Moonlit Grey
      accent: '#26304F', // Deep Balloon
      onPrimary: '#1C2743', // navy on the gold buttons, as on ayla.vitana.rsvp
      splash: '#101426'
    },
    // A guest who switches to light gets the party in daylight: cream paper,
    // navy ink, and a deeper gold and coral that read on it.
    lightColors: {
      primary: '#B7791F', // Deep Gold
      secondary: '#D64545', // Ripe Coral
      bg: '#FFFDF5', // Cream
      card: '#FFFFFF',
      text: '#1C2743', // Navy Ink
      muted: '#5B6478',
      accent: '#FFF1CC',
      onPrimary: '#FFFFFF',
      splash: '#FFFDF5'
    },
    openThemeColors: {
      dark: { onFill: '#1C2743' },
      light: { primary: '#8F5C12' }
    },
    defaultTheme: 'dark',
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'squircle',
      layout: 'classic',
      borderStyle: 'thin',
      specialEffect: 'confetti',
      decoration: 'balloons'
    },
    // The envelope's seal covers the name; new invitations open with it in full
    // view, on a button that reads (openThemeColors), then on the photo in the
    // gold arch.
    starter: { options: { splashStyle: 'clean', openTheme: 'dark', layout: 'regal' } }
  },
  {
    // For a girl's birthday that should open like a royal invitation: her
    // photo large in a gold arch under a crown (layout 'regal'), royal purple
    // and gold, "Princesa de Deus". A lit royal purple rather than a near-black
    // night, so the purple reads as purple; every text colour stays AA on it.
    id: 'princesa-de-deus',
    name: 'Princesa de Deus',
    about: 'Capa com coroa e a foto num arco dourado, em roxo real.',
    forType: 'birthday',
    category: 'Dark',
    tag: 'Aniversário',
    colors: {
      primary: '#F2CF7A', // Royal Gold
      secondary: '#DDA8FF', // Orchid
      bg: '#2E1650', // Royal Purple
      card: '#3D2066', // Velvet
      text: '#FFF8EC', // Ivory
      muted: '#DCCFEE', // Lilac Mist
      accent: '#4C2A7C', // Amethyst
      onPrimary: '#2A1240', // deep violet on the gold buttons
      splash: '#2E1650'
    },
    // A guest who switches to light gets a pale lavender page with a deeper
    // gold and violet that read on it.
    lightColors: {
      primary: '#845A08', // Antique Gold (AA on the page and the lavender panels)
      secondary: '#7B2CBF', // Royal Violet
      bg: '#FBF6FF', // Lavender White
      card: '#FFFFFF',
      text: '#2A1240',
      muted: '#675480',
      accent: '#F1E4FF',
      onPrimary: '#FFFFFF',
      splash: '#FBF6FF'
    },
    defaultTheme: 'dark',
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'regal',
      borderStyle: 'ornate',
      specialEffect: 'confetti',
      decoration: 'none',
      splash: 'regal'
    }
  },
  {
    // The boy's counterpart of Princesa de Deus: the same regal opening, in
    // royal navy and gold, "Príncipe de Deus". A lit royal navy rather than a
    // near-black midnight, so the blue reads as blue; every text colour stays
    // AA on it.
    id: 'principe-de-deus',
    name: 'Príncipe de Deus',
    about: 'Capa com coroa e a foto num arco dourado, em azul real.',
    forType: 'birthday',
    category: 'Dark',
    tag: 'Aniversário',
    colors: {
      primary: '#F2CF7A', // Royal Gold
      secondary: '#9CC4FF', // Sky Sapphire
      bg: '#172A5E', // Royal Navy
      card: '#213772', // Royal Blue Velvet
      text: '#F7F4EA', // Ivory
      muted: '#D0DAF0', // Mist Blue
      accent: '#2C4585', // Sapphire
      onPrimary: '#0E1B40', // deep navy on the gold buttons
      splash: '#172A5E'
    },
    // A guest who switches to light gets a pale blue page with a deeper gold
    // and blue that read on it.
    lightColors: {
      primary: '#8A5F0A', // Antique Gold
      secondary: '#1F4FBF', // Royal Blue
      bg: '#F5F8FF', // Frost White
      card: '#FFFFFF',
      text: '#0E1B40',
      muted: '#4C5C86',
      accent: '#E3ECFF',
      onPrimary: '#FFFFFF',
      splash: '#F5F8FF'
    },
    defaultTheme: 'dark',
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'regal',
      borderStyle: 'ornate',
      specialEffect: 'confetti',
      decoration: 'none',
      splash: 'regal'
    }
  },
  {
    // Princesa de Deus's regal opening (crown, arch, gold-ringed photo) in
    // lilac, rose, rose gold and beige: rose gold on a dusky lilac night,
    // beige text, rose as the second colour. "Noite Lilás".
    id: 'noite-lilas',
    name: 'Noite Lilás',
    about: 'Capa com coroa e a foto em arco, em ouro rosa e lilás escuro.',
    forType: 'birthday',
    category: 'Dark',
    tag: 'Aniversário',
    colors: {
      primary: '#E9B8A3', // Rose Gold
      secondary: '#F0A6B9', // Rose
      bg: '#251B30', // Lilac Night
      card: '#33263F', // Plum Velvet
      text: '#F6EBDD', // Beige
      muted: '#C9B6DA', // Lilac Mist
      accent: '#433352', // Lilac Shadow
      onPrimary: '#3A2436', // deep plum on the rose-gold buttons
      splash: '#251B30'
    },
    // A guest who switches to light gets a beige page with a deeper rose gold
    // and lilac that read on it.
    lightColors: {
      primary: '#985A50', // Deep Rose Gold
      secondary: '#7E5BA6', // Lilac
      bg: '#FAF4EF', // Beige
      card: '#FFFFFF',
      text: '#3A2436', // Plum Ink
      muted: '#6E5A72',
      accent: '#EFE3EC', // Rose Mist
      onPrimary: '#FFFFFF',
      splash: '#FAF4EF'
    },
    defaultTheme: 'dark',
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'regal',
      borderStyle: 'ornate',
      specialEffect: 'confetti',
      decoration: 'none',
      splash: 'regal'
    }
  },
  {
    // Princesa de Deus's regal opening with all four of a customer's colours
    // in view: a lilac cover and lilac panels on a beige page, rose gold for
    // the name, frame and buttons, deep rose for the smaller text and plum
    // ink. Every text colour, the lilac included, is AA on the page, the
    // panels and the cover.
    id: 'lilas-ouro-rosa',
    name: 'Lilás e Ouro Rosa',
    about: 'Capa com coroa, a foto em arco e uma contagem decrescente com estrelas.',
    forType: 'birthday',
    category: 'Clássico',
    tag: 'Aniversário',
    colors: {
      primary: '#8A4E57', // Rose Gold (pink-leaning, so it reads as rose gold, not brick)
      secondary: '#6F55A0', // Lilac (the frame's and the name's sheen; AA as text too)
      bg: '#F6EDE2', // Beige
      card: '#EEE3F6', // Lilac Panel
      text: '#3A2745', // Plum Ink
      muted: '#8E4A64', // Deep Rose
      accent: '#EFC9D3', // Rose Blush
      onPrimary: '#FFF8F0', // beige on the rose-gold buttons
      splash: '#E8DBF2' // Lilac cover
    },
    // In dark (a guest's dark-mode phone, or the toggle) it's a lit dusky
    // lilac, never near-black, with a light rose gold, lilac and rose that
    // read on it, its own nav bar, form labels and disabled button, and the
    // age in rose gold rather than the shared yellow gold.
    darkColors: {
      primary: '#F6D0C2', // Light Rose Gold
      secondary: '#E4D6F7', // Light Lilac
      bg: '#554469', // Dusky Lilac
      card: '#5F4C74', // Lilac Panel
      text: '#FDF6EE', // Beige
      muted: '#F8D3DD', // Rose
      accent: '#6E5A84', // Lilac Shadow
      onPrimary: '#3A2745', // plum ink on the rose-gold buttons
      splash: '#5B496F', // Lilac cover
      nav: 'rgba(95, 76, 116, 0.9)', // the panel lilac
      label: '#E9CFDF',
      track: 'rgba(253, 246, 238, 0.18)',
      disabled: '#7A6790',
      ageGold: 'linear-gradient(100deg, #C98F7E 0%, #FBE3D8 22%, #E2A994 40%, #FFF3EC 52%, #D49A86 66%, #F6D0C2 82%, #B77C6C 100%)'
    },
    defaultTheme: 'light',
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'regal',
      borderStyle: 'ornate',
      specialEffect: 'confetti',
      decoration: 'none',
      splash: 'regal',
      countdownTick: 'sparkles'
    }
  },
  {
    // A picture book: the cover opens in the middle onto a full-page picture
    // with the name over it, then the party's timeline and instant photos,
    // with balloons let go as it opens. Cream paper, indigo ink, raspberry.
    id: 'livro-de-historias',
    name: 'Livro de Histórias',
    about: 'Um conto de aniversário: capa ilustrada, a festa em capítulos, confetes e um final feliz.',
    forType: 'birthday',
    category: 'Clássico',
    tag: 'Aniversário',
    colors: {
      primary: '#54459B', // Indigo Ink
      secondary: '#B0395A', // Raspberry Cover
      bg: '#FFF9EE', // Cream Page
      card: '#FFFFFF',
      text: '#2B2447',
      muted: '#655D80',
      accent: '#EAE4F8'
    },
    darkColors: {
      primary: '#B9ACF2', // Moonlit Indigo
      secondary: '#F4A3B8',
      bg: '#211C36', // Bedtime
      card: '#2C2647',
      text: '#FFF9EE',
      muted: '#C5BDDD',
      accent: '#3A3359',
      onPrimary: '#211C36',
      onFill: '#211C36',
      splash: '#211C36'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'squircle',
      layout: 'classic',
      borderStyle: 'none',
      specialEffect: 'confetti'
    },
    setup: { splashStyle: 'hero', galleryLayout: 'grid', programStyle: 'list' },
    starter: {
      // The cover already fills the page with the picture; inside, it's framed.
      options: { askAttendingCount: true, layout: 'regal' },
      words: {
        splashIntro: 'Era uma vez…',
        splashButton: 'Abrir o livro',
        message: 'Era uma vez uma festa que só ficava completa com todos os amigos. Venha fazer parte da história!',
        programTitle: 'Os Capítulos',
        galleryTitle: 'As Ilustrações',
        closingText: 'E brincaram felizes até ao fim da festa.'
      },
      fresh: {
        splashImage: '/demo-art/lua.jpg',
        programItems: [
          { id: '1', time: '14:00', title: 'Capítulo 1: A Chegada', location: '' },
          { id: '2', time: '15:00', title: 'Capítulo 2: Jogos e Música', location: '' },
          { id: '3', time: '16:30', title: 'Capítulo 3: O Bolo', location: '' }
        ]
      }
    }
  },
  {
    // Vitana's own birthday template, in the same brand colours: a cake. The
    // guest blows out the age, standing on it as number candles; crimson icing
    // drips over the page and the programme is the cake's tiers (layout
    // 'candles'). For a child or a grown-up alike.
    id: 'vitana-aniversarios',
    name: 'Vitana Aniversários',
    about: 'A idade em velas para soprar, cobertura carmim a escorrer e a festa servida em andares de bolo.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Vitana',
    colors: {
      primary: '#CA1640', // Vitana Crimson
      secondary: '#8F1130', // Cherry
      bg: '#FFF7F8', // Whipped Cream
      card: '#FFFFFF',
      text: '#16171D', // Ink
      muted: '#5F6474',
      accent: '#F9DCE3' // Pink Icing
    },
    darkColors: {
      primary: '#F5708F',
      secondary: '#F7A3B6',
      bg: '#0D0E12',
      card: '#191A1F',
      text: '#F5F5F5',
      muted: '#A9ABB5',
      accent: '#3A1822',
      onPrimary: '#2B0812',
      onFill: '#2B0812',
      splash: '#0D0E12'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'squircle',
      layout: 'candles',
      borderStyle: 'none',
      specialEffect: 'confetti'
    },
    setup: { splashStyle: 'candle', galleryLayout: 'plates', programStyle: 'list' },
    starter: {
      words: {
        splashButton: 'Soprar e abrir',
        message: 'As velas já estão no bolo. Só faltam as pessoas de quem mais gostamos para as soprar connosco.',
        programTitle: 'A Festa, Fatia a Fatia',
        galleryTitle: 'Momentos Doces',
        rsvpTitle: 'Guardamos uma fatia?'
      },
      fresh: {
        showCountdown: false, // the calendar already counts the days
        programItems: [
          { id: '1', time: '15:00', title: 'Chegada', location: '' },
          { id: '2', time: '16:00', title: 'Convívio', location: '' },
          { id: '3', time: '17:30', title: 'Bolo e Parabéns', location: '' }
        ]
      }
    }
  },
  {
    // A manga of the guest of honour's own, for teenagers and grown-ups who
    // grew up on them: ink on paper with one yellow. The cover is a volume cut
    // in two, the pages are slanted frames (layout 'panels'). Our own drawing:
    // no series' characters, and no Japanese lettering as decoration.
    id: 'otaku',
    name: 'Otaku',
    about: 'Para otakus: um mangá com a capa cortada ao meio, as fotos em quadradinhos e a festa cena a cena.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Mangá',
    colors: {
      primary: '#111111', // Ink
      secondary: '#4A4A4A',
      bg: '#FFFFFF', // Paper
      card: '#FFFFFF',
      text: '#111111',
      muted: '#4F4F4F',
      accent: '#FFD400' // Spot Yellow
    },
    darkColors: {
      primary: '#FFD400',
      secondary: '#D9D9D9',
      bg: '#0E0E0E',
      card: '#1A1A1A',
      text: '#FFFFFF',
      muted: '#BDBDBD',
      accent: '#FFD400',
      onPrimary: '#111111',
      onFill: '#111111',
      splash: '#0E0E0E'
    },
    fonts: {
      heading: 'Dela Gothic One',
      body: 'M PLUS 1'
    },
    styles: {
      photoShape: 'square',
      layout: 'panels',
      borderStyle: 'none',
      specialEffect: 'none'
    },
    setup: { splashStyle: 'slash', galleryLayout: 'panels', programStyle: 'list' },
    starter: {
      words: {
        splashIntro: 'Edição especial de aniversário',
        splashButton: 'Abrir o volume',
        message: 'Nenhuma boa história se faz sozinho. Este capítulo começa quando chegarem os companheiros de sempre.',
        programTitle: 'A Festa, Cena a Cena',
        galleryTitle: 'Capítulos Anteriores',
        rsvpTitle: 'Entra nesta história?'
      },
      fresh: {
        showCountdown: false, // the calendar already counts the days
        programItems: [
          { id: '1', time: '15:00', title: 'Chegada', location: '' },
          { id: '2', time: '16:00', title: 'Jogos e Convívio', location: '' },
          { id: '3', time: '17:30', title: 'Bolo e Parabéns', location: '' }
        ]
      }
    }
  },
  {
    // A match day, for a child or a grown-up: the guest takes the penalty, the
    // age is the number on the shirt and the programme is on the tactics board
    // (layout 'pitch'). The main colour is the shirt's, so it can be their
    // team's; never a club's name, crest or player.
    id: 'futebol',
    name: 'Futebol',
    about: 'Um penálti para abrir o convite, a idade nas costas da camisola e a festa no quadro táctico. Escolha a cor da equipa.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Futebol',
    colors: {
      primary: '#1238C9',
      team: '#1238C9', // The Shirt
      secondary: '#0A6B38', // Grass
      bg: '#FFFFFF', // Chalk
      card: '#F2F6F3',
      text: '#14161F',
      muted: '#4E5661',
      accent: '#0A7A3F'
    },
    darkColors: {
      primary: '#FFFFFF', // Chalk
      secondary: '#7FD6A3',
      bg: '#08110C', // Night Match
      card: '#122019',
      text: '#F5F8F6',
      muted: '#AFBDB5',
      accent: '#0A7A3F',
      onPrimary: '#14161F',
      onFill: '#14161F',
      splash: '#08110C'
    },
    fonts: {
      heading: 'Sofia Sans Extra Condensed',
      body: 'Sofia Sans'
    },
    styles: {
      photoShape: 'square',
      layout: 'pitch',
      borderStyle: 'none',
      specialEffect: 'none'
    },
    setup: { splashStyle: 'penalty', galleryLayout: 'stickers', programStyle: 'list' },
    starter: {
      words: {
        splashIntro: 'Convite para o grande jogo',
        splashButton: 'Marcar golo',
        message: 'A equipa só fica completa com as pessoas de quem mais gostamos. Este jogo é para ganhar em festa, do apito inicial ao bolo.',
        programTitle: 'O Plano de Jogo',
        galleryTitle: 'A Caderneta',
        rsvpTitle: 'Entra em campo connosco?'
      },
      fresh: {
        showCountdown: false, // the calendar already counts the days
        programItems: [
          { id: '1', time: '15:00', title: 'Chegada', location: '' },
          { id: '2', time: '16:00', title: 'Jogos e Convívio', location: '' },
          { id: '3', time: '17:30', title: 'Bolo e Parabéns', location: '' }
        ]
      }
    }
  },
  {
    // A toy box, for a girl or a grown-up's pink party: the guest pulls the bow
    // and finds the tray inside (layout 'toybox'). A doll of our own: never a
    // brand's name, lettering, logo or exact pink.
    id: 'boneca',
    tintedPage: true,
    name: 'Boneca',
    about: 'Uma caixa de brinquedo com um laço para puxar, os acessórios lá dentro e a festa num guarda-roupa.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Boneca',
    colors: {
      primary: '#CC1862', // The Box
      secondary: '#9C1450',
      bg: '#FFF0F6', // Tissue Paper
      card: '#FFFFFF',
      text: '#3A0B24', // Plum
      muted: '#74405A',
      accent: '#FFD3E4' // Satin
    },
    darkColors: {
      primary: '#FF9CC6',
      secondary: '#FFC4DC',
      bg: '#24071A', // Lights Out
      card: '#361026',
      text: '#FFF1F7',
      muted: '#E4B8CD',
      accent: '#FFD3E4',
      onPrimary: '#3A0B24',
      onFill: '#3A0B24',
      splash: '#24071A'
    },
    fonts: {
      heading: 'Shrikhand',
      body: 'Figtree'
    },
    styles: {
      photoShape: 'square',
      layout: 'toybox',
      borderStyle: 'none',
      specialEffect: 'none'
    },
    setup: { splashStyle: 'bow', galleryLayout: 'booth', programStyle: 'list' },
    starter: {
      words: {
        splashIntro: 'Edição única',
        splashButton: 'Puxar o laço',
        message: 'A caixa está aberta e só falta o melhor: as pessoas com quem mais gostamos de brincar, dançar e cantar os parabéns.',
        programTitle: 'Peça a Peça',
        galleryTitle: 'A Sessão de Fotos',
        rsvpTitle: 'Vem brincar connosco?'
      },
      fresh: {
        showCountdown: false, // the calendar already counts the days
        programItems: [
          { id: '1', time: '15:00', title: 'Chegada', location: '' },
          { id: '2', time: '16:00', title: 'Brincadeiras e Dança', location: '' },
          { id: '3', time: '17:30', title: 'Bolo e Parabéns', location: '' }
        ]
      }
    }
  },
  {
    // A child's safari: whoever is celebrating is seen through binoculars, then
    // in the sun over the savanna (layout 'trail'). Mozambique's own animals.
    id: 'safari',
    name: 'Safari',
    about: 'Uns binóculos para espreitar, a savana ao pôr do sol e a festa num trilho de animais.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Safari',
    colors: {
      primary: '#AD430D', // Sunset
      team: '#AD430D',
      secondary: '#3E5B2A', // Bush
      bg: '#FBF1DC', // Sand
      card: '#FFFAEE',
      text: '#2B1D12', // Earth
      muted: '#65533B',
      accent: '#FFC94A' // Sun
    },
    darkColors: {
      primary: '#FFB65C',
      secondary: '#A9C98A',
      bg: '#141B10', // The Bush at Night
      card: '#202A1A',
      text: '#FAF3E3',
      muted: '#C2BCA2',
      accent: '#FFC94A',
      onPrimary: '#2B1D12',
      onFill: '#2B1D12',
      splash: '#141B10'
    },
    fonts: { heading: 'Rammetto One', body: 'Nunito' },
    styles: { photoShape: 'circle', layout: 'trail', borderStyle: 'none', specialEffect: 'none' },
    setup: { splashStyle: 'binoculars', galleryLayout: 'fieldnotes', programStyle: 'list' },
    starter: {
      words: {
        splashIntro: 'Silêncio… quem vem aí?',
        splashButton: 'Ver mais de perto',
        message: 'Vamos partir em expedição e queremos os melhores exploradores connosco. Tragam olhos atentos e vontade de brincar.',
        programTitle: 'O Trilho da Festa',
        galleryTitle: 'Já Avistados',
        rsvpTitle: 'Vem na expedição?'
      },
      fresh: {
        showCountdown: false, // the calendar already counts the days
        programItems: [
          { id: '1', time: '15:00', title: 'Chegada', location: '' },
          { id: '2', time: '16:00', title: 'Jogos e Brincadeiras', location: '' },
          { id: '3', time: '17:30', title: 'Bolo e Parabéns', location: '' }
        ]
      }
    }
  },
  {
    // The cloth of every Mozambican celebration, in prints of our own
    // (cloth/prints.ts): the invitation comes wrapped in two of them. The
    // older, retired 'capulana' is another template.
    id: 'nossa-capulana',
    name: 'Capulana',
    about: 'O convite vem embrulhado em duas capulanas, e cada momento do dia tem o seu padrão.',
    category: 'Moderno',
    tag: 'Capulana',
    colors: {
      primary: '#27318B', // Indigo
      team: '#27318B',
      secondary: '#A8320F', // Brick
      bg: '#FFF9EE',
      card: '#FFFFFF',
      text: '#1B1A2E',
      muted: '#56536B',
      accent: '#F4A91F' // Saffron
    },
    darkColors: {
      primary: '#F9BC55', // Saffron, lit
      secondary: '#F5A084',
      bg: '#11132A', // Indigo Night
      card: '#1C1F40',
      text: '#FFF6E3',
      muted: '#BCBCD6',
      accent: '#F4A91F',
      onPrimary: '#1B1A2E',
      onFill: '#1B1A2E',
      splash: '#11132A'
    },
    fonts: { heading: 'Young Serif', body: 'Albert Sans' },
    styles: { photoShape: 'diamond', layout: 'cloth', borderStyle: 'none', specialEffect: 'none' },
    setup: { splashStyle: 'wrap', galleryLayout: 'patchwork', programStyle: 'list' },
    starter: {
      words: {
        splashButton: 'Desdobrar',
        message: 'Uma capulana embrulha, aconchega e junta as pessoas. É assim que queremos este dia, com a nossa gente toda à volta.',
        coupleTitle: 'Do Mesmo Pano',
        coupleSubtitle: 'Dois padrões que ficam bem juntos',
        storyTitle: 'Ponto por Ponto',
        storyContent: 'Fomo-nos conhecendo devagar, um ponto de cada vez.\nHoje já não sabemos onde acaba um e começa o outro.',
        programTitle: 'O Nosso Dia',
        galleryTitle: 'A Manta dos Dois',
        rsvpTitle: 'Estamos juntos?'
      },
      // The calendar already counts the days.
      fresh: { showCountdown: false }
    }
  },
  {
    // A grown-up's party, or a teenager's: the tap puts the needle down and the
    // music starts; the rest is the prize for all those years (layout 'vinyl').
    id: 'disco-de-ouro',
    name: 'Disco de Ouro',
    about: 'A agulha desce, a música começa e o prémio é um disco de ouro por tantos anos de sucessos.',
    forType: 'birthday',
    category: 'Moderno',
    tag: 'Disco de Ouro',
    colors: {
      primary: '#0E5447', // The Sleeve
      team: '#0E5447',
      secondary: '#7A5510', // Old Gold
      bg: '#F8F2E2',
      card: '#FFFCF3',
      text: '#14110C', // Vinyl
      muted: '#595140',
      accent: '#E2B13C' // Gold
    },
    darkColors: {
      primary: '#EDC25C', // Gold
      secondary: '#8FD0BE',
      bg: '#0D0F0D',
      card: '#191D1A',
      text: '#FAF5E6',
      muted: '#BDB8A6',
      accent: '#E2B13C',
      onPrimary: '#14110C',
      onFill: '#14110C',
      splash: '#0D0F0D'
    },
    fonts: { heading: 'Righteous', body: 'Outfit' },
    styles: { photoShape: 'square', layout: 'vinyl', borderStyle: 'none', specialEffect: 'none' },
    setup: { splashStyle: 'record', galleryLayout: 'sleeves', programStyle: 'list' },
    starter: {
      words: {
        splashIntro: 'O convite para a festa do ano',
        splashButton: 'Pôr a tocar',
        message: 'Cada ano trouxe a sua música, da marrabenta ao que toca hoje, e as melhores dançam-se com amigos. Guardámos-lhe um lugar na pista.',
        programTitle: 'O Alinhamento',
        galleryTitle: 'Os Grandes Êxitos',
        rsvpTitle: 'Dança connosco?'
      },
      fresh: {
        showCountdown: false, // the calendar already counts the days
        programItems: [
          { id: '1', time: '18:00', title: 'Chegada', location: '' },
          { id: '2', time: '19:30', title: 'Jantar', location: '' },
          { id: '3', time: '21:00', title: 'Bolo, Parabéns e Dança', location: '' }
        ]
      }
    }
  }
];


/** The templates offered for one invitation type, for pickers and galleries: the retired ones left out. */
export function templatesFor(type: InvitationType): Template[] {
  return TEMPLATES.filter(t => !t.retired && (t.forType ?? 'wedding') === type);
}

export function getTemplate(id: string): Template {
  return TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
}

/** The invitation's corner decoration: its own choice, else its template's. */
export function resolveDecoration(own: TemplateDecoration | null | undefined, template: Template): TemplateDecoration {
  return own || template.styles.decoration || 'none';
}
