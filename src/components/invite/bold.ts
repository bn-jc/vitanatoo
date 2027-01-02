import type { InviteColors } from "@/lib/invitations";
import { deepForWhite, readableOn } from "@/lib/contrast";

/** The trail, cloth and vinyl layouts paint large areas in one colour, the same in both themes, with white on it. */
export const WHITE = "#FFFFFF";
export const boldColour = (c: Pick<InviteColors, "primary" | "team">) => deepForWhite(c.team ?? c.primary);

/** The same colour as a line round a card: lighter where the page is too dark to show it. */
export const lineColour = (c: InviteColors) => readableOn(readableOn(boldColour(c), c.bg, 3), c.card, 3);

/** The invitation's colours for something printed on that colour. */
export function onBold(c: InviteColors, ink: string): InviteColors {
  const bold = boldColour(c);
  return { ...c, bg: bold, card: bold, primary: WHITE, secondary: WHITE, text: WHITE, muted: WHITE, onPrimary: ink, onFill: ink };
}
