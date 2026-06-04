export type Category = 'Clássico' | 'Moderno' | 'Minimalista' | 'Dark' | 'Vintage';

export const CATEGORIES: Category[] = ['Clássico', 'Moderno', 'Minimalista', 'Dark', 'Vintage'];

export interface Template {
  id: string;
  name: string;
  category: Category;
  tag?: string;
  colors: {
    primary: string;
    secondary: string;
    bg: string;
    card: string;
    text: string;
    muted: string;
    accent?: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
  styles: {
    photoShape: 'arch' | 'diamond' | 'circle' | 'square' | 'polaroid' | 'squircle' | 'heart';
    layout: 'centered' | 'magazine';
    borderStyle: 'none' | 'thin' | 'ornate';
    specialEffect?: 'petals' | 'confetti' | 'none';
  };
}

export const TEMPLATES: Template[] = [
  {
    id: 'vitana',
    name: 'Vitana Premium',
    category: 'Moderno',
    tag: 'Signature',
    colors: {
      primary: '#9E7E56', // Warm Bronze/Gold
      secondary: '#C5A880', // Gold
      bg: '#FAF8F5', // Creamy Linen
      card: '#FFFFFF',
      text: '#1C1917', // Deep Charcoal
      muted: '#78716C', // Stone Gray
      accent: '#EAE3D2' // Light Sand
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'magazine',
      borderStyle: 'thin',
      specialEffect: 'petals'
    }
  },
  {
    id: 'onyx',
    name: 'Onyx Royale',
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
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'centered',
      borderStyle: 'ornate',
      specialEffect: 'none'
    }
  },
  {
    id: 'bazaruto',
    name: 'Bazaruto Sun',
    category: 'Moderno',
    tag: 'Sunny',
    colors: {
      primary: '#D95D39', // Terracotta Orange
      secondary: '#107B80', // Deep Marine Teal
      bg: '#FDFBF7', // Sands of Bazaruto
      card: '#F9F6F0', // Soft shell beige
      text: '#1B2A36', // Deep Navy
      muted: '#5F7586', // Ocean Slate
      accent: '#F2CC8F'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'polaroid',
      layout: 'magazine',
      borderStyle: 'none',
      specialEffect: 'confetti'
    }
  },
  {
    id: 'limpopo',
    name: 'Limpopo Sunset',
    category: 'Moderno',
    tag: 'Vibrant',
    colors: {
      primary: '#A62B2B', // African Earth Red
      secondary: '#E07A5F', // Sunset Orange
      bg: '#FDF8F5', // Sahara Sand
      card: '#FFFFFF',
      text: '#2B1D0C', // Espresso Black
      muted: '#7D6B58', // Acacia Stone
      accent: '#F2CC8F'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'magazine',
      borderStyle: 'none',
      specialEffect: 'none'
    }
  },
  {
    id: 'sakura',
    name: 'Sakura Soft',
    category: 'Clássico',
    colors: {
      primary: '#D48C9E', // Elegant Dusty Sakura Rose
      secondary: '#E5A9B8', // Soft Blush Pink
      bg: '#FAF4F5', // Mist White with pink undertone
      card: '#FFFFFF',
      text: '#2E2528', // Deep plum charcoal
      muted: '#8E7C80', // Muted mauve/stone
      accent: '#F5D6DD'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'centered',
      borderStyle: 'thin',
      specialEffect: 'petals'
    }
  },
  {
    id: 'minimal',
    name: 'Nordic Clean',
    category: 'Minimalista',
    colors: {
      primary: '#1E2022', // Nordic Ash Black
      secondary: '#4E5154', // Granite Gray
      bg: '#F5F6F8', // Crisp Glacial White
      card: '#FFFFFF',
      text: '#111215', // Deep Slate Black
      muted: '#868C93', // Cool Mist Gray
      accent: '#D1D5DB'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'square',
      layout: 'centered',
      borderStyle: 'none',
      specialEffect: 'none'
    }
  },
  {
    id: 'maputo',
    name: 'Maputo Gold',
    category: 'Moderno',
    tag: 'Elite',
    colors: {
      primary: '#D4AF37', // Rich Pure Gold
      secondary: '#1A3A34', // Ultra Deep Emerald Slate
      bg: '#FAF8F2', // Warm Imperial Pearl
      card: '#FFFFFF',
      text: '#141F1D', // Rich Forest Obsidian
      muted: '#63726F', // Muted Sage Gray
      accent: '#E5D5A1'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'magazine',
      borderStyle: 'thin',
      specialEffect: 'none'
    }
  },
  {
    id: 'emerald',
    name: 'Emerald Garden',
    category: 'Vintage',
    colors: {
      primary: '#1A5F3A', // Deep Magical Emerald
      secondary: '#7FA88B', // Soft Sage
      bg: '#F4F7F4', // Fresh Garden Dew White
      card: '#FFFFFF',
      text: '#112F1E', // Rich Spruce Black
      muted: '#527E64', // Forest Moss Green
      accent: '#D4EFDF'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'arch',
      layout: 'centered',
      borderStyle: 'ornate',
      specialEffect: 'petals'
    }
  },
  {
    id: 'vintage',
    name: 'Vintage Grace',
    category: 'Vintage',
    colors: {
      primary: '#705342', // Rich Antique Walnut
      secondary: '#A88C7D', // Soft Dusty Cocoa
      bg: '#F5F2EB', // Aged Parchment
      card: '#FAF8F5',
      text: '#3B2B20', // Dark Dark Chocolate
      muted: '#8C776A', // Sepia Dust
      accent: '#D6C7BC'
    },
    fonts: {
      heading: 'Playfair Display',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'polaroid',
      layout: 'centered',
      borderStyle: 'ornate',
      specialEffect: 'none'
    }
  },
  {
    id: 'tofo',
    name: 'Tofo Azure',
    category: 'Moderno',
    tag: 'Fresh',
    colors: {
      primary: '#0F749F', // Deep Crystalline Turquoise
      secondary: '#8AD1E8', // Lagoon Sky Blue
      bg: '#F2FAFD', // Sea Foam White
      card: '#FFFFFF',
      text: '#072C3F', // Deep Marine Abyssal Navy
      muted: '#4FA4C4', // Warm Ocean Azure
      accent: '#D0EDF5'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'circle',
      layout: 'magazine',
      borderStyle: 'none',
      specialEffect: 'confetti'
    }
  },
  {
    id: 'monochrome',
    name: 'Bold Urban',
    category: 'Minimalista',
    colors: {
      primary: '#000000', // Pitch Black
      secondary: '#2B2B2B', // Rich Dark Graphite
      bg: '#FAFAFA', // Pure Studio White
      card: '#FFFFFF',
      text: '#000000',
      muted: '#757575', // Medium Studio Gray
      accent: '#EEEEEE'
    },
    fonts: {
      heading: 'Outfit',
      body: 'Outfit'
    },
    styles: {
      photoShape: 'square',
      layout: 'magazine',
      borderStyle: 'thin',
      specialEffect: 'none'
    }
  }
];

export function getTemplate(id: string): Template {
  return TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
}
