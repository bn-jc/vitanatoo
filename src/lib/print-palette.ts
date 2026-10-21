import type { Invitation } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";

export interface PrintPalette {
  primary: string;
  secondary: string;
  text: string;
  muted: string;
  heading: string;
}

/** The invitation's own palette and heading font, for printing on white
 * paper (the table cards, the door list): a dark template keeps its accents
 * but gets dark text. */
export function printPalette(inv: Pick<Invitation, "templateId" | "customColors">): PrintPalette {
  const tmpl = getTemplate(inv.templateId || "onyx");
  const c = { ...tmpl.colors, ...Object.fromEntries(Object.entries(inv.customColors ?? {}).filter(([, v]) => v)) };
  const darkPaper = tmpl.category === "Dark" && !inv.customColors?.bg;
  return {
    primary: c.primary,
    secondary: c.secondary,
    text: darkPaper ? "#1C1A17" : c.text,
    muted: darkPaper ? "#6B6259" : c.muted,
    heading: tmpl.fonts.heading,
  };
}
