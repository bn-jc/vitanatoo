import type { Invitation, InviteColors } from "@/lib/invitations";
import type { Template } from "@/lib/templates";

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
 */
export function resolveInviteColors(
  inv: Pick<Invitation, "customColors" | "openTheme">,
  tmpl: Pick<Template, "colors" | "category" | "lightColors" | "darkColors" | "openThemeColors">,
  theme: InviteTheme,
): InviteColors {
  const c = themedColors(inv, tmpl, theme);
  // Only for invitations that carry the setting, so live ones keep their look;
  // a couple's own colour (and the text on it) is theirs.
  const own = inv.openTheme ? tmpl.openThemeColors?.[theme] : undefined;
  return own && !inv.customColors?.primary && !inv.customColors?.bg ? { ...c, ...own } : c;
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
