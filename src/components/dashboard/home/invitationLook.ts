import type { InvitationListItem } from "@/lib/invitations";
import { invitationNames } from "@/lib/couple-names";
import { getTemplate } from "@/lib/templates";
import { resolveInviteColors } from "@/lib/invite-colors";

/** What the dashboard home draws an invitation with: its heading and its template's own colours. */
export function invitationLook(inv: InvitationListItem) {
  const tmpl = getTemplate(inv.templateId || "vitana");
  const theme = inv.openTheme === "dark" || inv.openTheme === "light" ? inv.openTheme : tmpl.defaultTheme ?? (tmpl.category === "Dark" ? "dark" : "light");
  return {
    heading: inv.title?.trim() || invitationNames(inv, "bride-first"),
    colors: resolveInviteColors(inv, tmpl, theme),
    photo: inv.splashImage || null,
  };
}
