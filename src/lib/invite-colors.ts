import type { Invitation, InviteColors } from "@/lib/invitations";
import type { Template } from "@/lib/templates";
import { contrastRatio, deepForWhite, inkOn, mixed, readableOn } from "@/lib/contrast";

export type InviteTheme = "light" | "dark";

/**
 * The colours an invitation is shown in: the template's palette, the
 * couple's custom colours on top, then the light/dark theme. A Dark
 * template shown light (or a light one shown dark) swaps to a neutral
 * light (or dark) palette, or the template's own (`lightColors`/
 * `darkColors`), unless the couple set their own background.
 *
 * Shared by the invite page (InviteClient, which follows the guest's
 * device/toggle) and the RSVP confirmation card (src/lib/rsvp-card.ts,
 * which uses the couple's chosen card theme), so both always match.
 *
 * Whatever comes out can be read (`legible()`), on invitations already sent
 * too: a colour is only touched when its text couldn't be read at all.
 */
export function resolveInviteColors(
  inv: Pick<Invitation, "customColors" | "openTheme">,
  tmpl: Pick<Template, "colors" | "category" | "lightColors" | "darkColors" | "openThemeColors" | "tintedPage">,
  theme: InviteTheme,
): InviteColors {
  const c = tinted(themedColors(inv, tmpl, theme), inv, tmpl, theme);
  // For invitations that carry the setting, and for any other whose main colour
  // can't be read in this theme (Mpingo Real's gold on white); a couple's own
  // colour isn't swapped for the template's.
  const corrected = !inv.customColors?.primary && !inv.customColors?.bg ? tmpl.openThemeColors?.[theme] : undefined;
  const own = inv.openTheme || !readsOn(c.primary, c) ? corrected : undefined;
  const page = legible(own ? { ...c, ...own } : c);
  // A yellow team stays yellow, in both themes, whatever its text needed.
  return tmpl.colors.team ? { ...page, team: inv.customColors?.primary || tmpl.colors.team } : page;
}

/** A page in its main colour's own shades follows the one the owner picked, unless they picked the page's too. */
function tinted(c: InviteColors, inv: Pick<Invitation, "customColors">, tmpl: Pick<Template, "colors" | "tintedPage">, theme: InviteTheme): InviteColors {
  const { primary, bg, card } = inv.customColors ?? {};
  if (!tmpl.tintedPage || !primary || primary === tmpl.colors.primary || bg) return c;
  const deep = deepForWhite(primary);
  return theme === "light"
    ? { ...c, bg: mixed(deep, "#FFFFFF", 0.07) }
    : { ...c, bg: mixed(deep, "#000000", 0.17), ...(card ? {} : { card: mixed(deep, "#000000", 0.27) }) };
}

/** Under this, text is lost rather than soft: large type's own minimum. */
const LOST = 3;
/** What a colour that was lost is brought to. */
const READS = 4.5;

const readsOn = (colour: string, c: InviteColors) => contrastRatio(colour, c.bg) >= LOST && contrastRatio(colour, c.card) >= LOST;

/**
 * The same colours, except those whose text can't be read in this theme (a
 * deep blue the couple picked, on the dark page; gold on white; white on
 * gold): those go darker or lighter, keeping their hue, just until they do.
 */
function legible(c: InviteColors): InviteColors {
  const fixed = (colour: string) => (readsOn(colour, c) ? colour : readableOn(readableOn(colour, c.bg, READS), c.card, READS));
  const primary = fixed(c.primary);
  const onFilled = (ink: string | undefined) => (contrastRatio(ink ?? "#FFFFFF", primary) >= LOST ? ink : inkOn(primary));
  const onPrimary = onFilled(c.onPrimary);
  const onFill = onFilled(c.onFill) ?? (onPrimary !== c.onPrimary ? onPrimary : undefined);
  return {
    ...c,
    primary,
    text: fixed(c.text),
    muted: fixed(c.muted),
    // Buttons run from one colour into the other: their text has to read on both ends.
    secondary: primary !== c.primary && contrastRatio(onPrimary ?? "#FFFFFF", c.secondary) < LOST ? primary : c.secondary,
    ...(onPrimary && { onPrimary }),
    ...(onFill && { onFill }),
  };
}

function themedColors(
  inv: Pick<Invitation, "customColors">,
  tmpl: Pick<Template, "colors" | "category" | "lightColors" | "darkColors">,
  theme: InviteTheme,
): InviteColors {
  // Spread (not picked) so extra template keys like `accent` still reach the page.
  const base: InviteColors = { ...tmpl.colors };
  const custom = inv.customColors;
  if (custom) {
    for (const key of ["primary", "secondary", "bg", "card", "text", "muted"] as const) {
      if (custom[key]) base[key] = custom[key]!;
    }
  }

  if (theme === "light" && tmpl.category === "Dark" && !custom?.bg) {
    if (tmpl.lightColors) {
      // The template's own light palette, under the couple's own colours.
      const light: InviteColors = { ...base, ...tmpl.lightColors };
      for (const key of ["primary", "secondary", "text", "muted", "card"] as const) {
        if (custom?.[key]) light[key] = custom[key]!;
      }
      return light;
    }
    return { ...base, bg: "#FFFFFF", card: "#F5F5F5", text: "#000000", muted: "#666666" };
  }
  if (theme === "dark" && tmpl.category !== "Dark" && !custom?.bg) {
    if (tmpl.darkColors) {
      // The template's own dark palette, under the couple's own colours.
      const dark: InviteColors = { ...base, ...tmpl.darkColors };
      for (const key of ["primary", "secondary", "text", "muted", "card"] as const) {
        if (custom?.[key]) dark[key] = custom[key]!;
      }
      return dark;
    }
    return { ...base, bg: "#0A0A0A", card: "#141414", text: "#FFFFFF", muted: "#A0A0A0" };
  }
  return base;
}
