import type { Template } from './templates';

/**
 * The birthday templates (`forType: 'birthday'`), in gallery order. Live
 * designs like the wedding ones: never restyle one, add a new id instead.
 */
export const BIRTHDAY_TEMPLATES: Template[] = [
  {
    // The first birthday template, in the spirit of the gift page made for
    // Ayla's first birthday: light sky blue with a warm yellow, round photo,
    // confetti.
    id: 'festa',
    name: 'Festa',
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
    }
  },
  {
    // After the hand-made ayla.vitana.rsvp: a party at night, gold, coral and
    // teal balloons over deep navy.
    id: 'noite-de-festa',
    name: 'Noite de Festa',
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
    }
  },
  {
    // For a girl's birthday that should open like a royal invitation: her
    // photo large in a gold arch under a crown (layout 'regal'), royal purple
    // and gold, "Princesa de Deus". A lit royal purple rather than a near-black
    // night, so the purple reads as purple; every text colour stays AA on it.
    id: 'princesa-de-deus',
    name: 'Princesa de Deus',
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
      splash: 'regal'
    }
  }
];
