import type { Template } from './templates';

/**
 * The wedding templates, in gallery order. Live designs: couples' real
 * invitations reference these by id, so never restyle one; ship a new look
 * as a new id (AGENTS.md §6).
 */
export const WEDDING_TEMPLATES: Template[] = [
  {
    id: 'vitana',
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
      photoShape: 'diamond',
      layout: 'classic',
      borderStyle: 'ornate',
      specialEffect: 'none'
    }
  },
  {
    id: 'bazaruto',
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
    }
  },
];
