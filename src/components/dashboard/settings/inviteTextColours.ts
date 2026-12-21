import type { Invitation, InviteColors } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "@/lib/invite-colors";

/** The colours a text box's "Cor" swatches show: the invitation's, in the theme it opens in. */
export function inviteTextColours(inv: Pick<Invitation, "templateId" | "customColors">): InviteColors {
  const tmpl = getTemplate(inv.templateId || "vitana");
  const theme = tmpl.defaultTheme ?? (tmpl.category === "Dark" ? "dark" : "light");
  return resolveInviteColors(inv, tmpl, theme);
}
