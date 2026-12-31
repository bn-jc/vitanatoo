import type { InviteColors } from "@/lib/invitations";
import { deepForWhite } from "@/lib/contrast";

/** The trail, cloth and vinyl layouts paint large areas in one colour, the same in both themes, with white on it. */
export const WHITE = "#FFFFFF";
export const boldColour = (c: Pick<InviteColors, "primary" | "team">) => deepForWhite(c.team ?? c.primary);

/** The invitation's colours for something printed on that colour. */
export function onBold(c: InviteColors, ink: string): InviteColors {
  const bold = boldColour(c);
  return { ...c, bg: bold, card: bold, primary: WHITE, secondary: WHITE, text: WHITE, muted: WHITE, onPrimary: ink, onFill: ink };
}
