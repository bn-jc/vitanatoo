import type { TemplatePattern } from './templatePatterns';
import type { InviteLayout } from './layouts';
import type { InvitationType } from './invitation-types';
import { WEDDING_TEMPLATES } from './template-data-wedding';
import { BIRTHDAY_TEMPLATES } from './template-data-birthday';

/** Ornament drawn over the page: watercolour flowers in the corners
 * (src/components/invite/FloralCorners.tsx) or balloons floating at the
 * sides (FloatingBalloons.tsx, for birthdays). */
export type TemplateDecoration = 'flowers' | 'balloons' | 'none';

export type Category = 'Clássico' | 'Moderno' | 'Minimalista' | 'Dark' | 'Vintage';

export const CATEGORIES: Category[] = ['Clássico', 'Moderno', 'Minimalista', 'Dark', 'Vintage'];

export interface Template {
  id: string;
  name: string;
  /** The invitation type it's designed for; unset = a wedding (every
   * template made before types existed). See templatesFor(). */
  forType?: InvitationType;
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
    /** Text on the primary colour (its buttons): set when white doesn't read on it. Unset = white. */
    onPrimary?: string;
    /** The cover's background. Unset = the neutral near-black (dark) or cream (light) every older template has. */
    splash?: string;
  };
  /**
   * Its own palette for a guest who switches a Dark template to light
   * (resolveInviteColors), instead of plain white and black with the dark
   * accent, which a bright gold can't survive. Unset on every template made
   * before it, which keep the plain one.
   */
  lightColors?: Partial<Template['colors']>;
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
    specialEffect?: 'petals' | 'confetti' | 'none';
    /** Faint decorative background tile, drawn in the invitation's colors
     * (see templatePatterns.ts). */
    pattern?: TemplatePattern;
    /** Watercolour bouquets in the corners, or balloons at the sides. */
    decoration?: TemplateDecoration;
    /** The cover (splash style) an invitation gets when it picks this template: unset = the invitation's own choice stays. */
    splash?: 'regal';
  };
}

/** Every template: the weddings first (the first is the fallback), then the birthdays. */
export const TEMPLATES: Template[] = [...WEDDING_TEMPLATES, ...BIRTHDAY_TEMPLATES];

/** The templates for one invitation type, for pickers and galleries. */
export function templatesFor(type: InvitationType): Template[] {
  return TEMPLATES.filter(t => (t.forType ?? 'wedding') === type);
}

export function getTemplate(id: string): Template {
  return TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
}

/** The invitation's corner decoration: its own choice, else its template's. */
export function resolveDecoration(own: TemplateDecoration | null | undefined, template: Template): TemplateDecoration {
  return own || template.styles.decoration || 'none';
}

/** The template a new invitation starts on: `requested` (e.g. a `?template=` link) when it's a real template id, else `fallback`. */
export function resolveStartingTemplateId(requested: string | null | undefined, fallback = "onyx"): string {
  // Only a wedding template: the wizard that calls this makes weddings.
  return requested && templatesFor('wedding').some(t => t.id === requested) ? requested : fallback;
}
