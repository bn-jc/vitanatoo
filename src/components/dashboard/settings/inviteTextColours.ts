import type { Invitation, InviteColors } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "@/lib/invite-colors";

/** The colours a text box's "Cor" swatches show: the invitation's, in the theme it opens in. */
export function inviteTextColours(inv: Pick<Invitation, "templateId" | "customColors" | "openTheme">): InviteColors {
  const tmpl = getTemplate(inv.templateId || "vitana");
  const theme = inv.openTheme === "dark" || inv.openTheme === "light" ? inv.openTheme : tmpl.defaultTheme ?? (tmpl.category === "Dark" ? "dark" : "light");
  return resolveInviteColors(inv, tmpl, theme);
}
