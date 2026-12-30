/**
 * Page layouts an invitation can use — how the opening screen and the
 * section titles look (see WelcomeHeader.tsx and SectionTitle.tsx).
 *
 * - classic: centered text over the page background, a script title.
 * - editorial: a full-bleed cover photo with the couple's names set large
 *   over it, like a magazine cover; tracked, uppercase section titles.
 * - card: a printed-invitation style opening screen — the script title,
 *   the couple, date and venue set together, with no frame around them;
 *   ornamental section dividers.
 * - regal: a birthday's opening screen — the birthday person's photo large in
 *   a gold arch under a crown, her name in script (birthdays only; a wedding
 *   that somehow has it draws as classic).
 * - magazine: a whole magazine rather than only its cover — names set as large
 *   as they fit, everything on the left edge, the story as an article, the
 *   programme as a ruled listing and the RSVP as a cut-out coupon (weddings
 *   only; a birthday that somehow has it draws as editorial).
 */
export type InviteLayout = 'classic' | 'editorial' | 'card' | 'regal' | 'magazine';

export const LAYOUTS: { id: InviteLayout; label: string; description: string; /** Said instead for a birthday. */ birthdayDescription?: string; /** Only offered for a birthday (it is built around the birthday person's photo). */ birthdayOnly?: boolean; /** Only offered for a wedding. */ weddingOnly?: boolean }[] = [
  { id: 'classic', label: 'Clássico', description: 'Texto centrado e título manuscrito' },
  { id: 'editorial', label: 'Editorial', description: 'Foto de capa em ecrã inteiro, como uma revista' },
  { id: 'card', label: 'Cartão', description: 'Como um convite impresso: título, noivos, data e local juntos', birthdayDescription: 'Como um convite impresso: título, nome, data e local juntos' },
  { id: 'regal', label: 'Real', description: 'A aniversariante em destaque: foto grande em moldura dourada, com coroa', birthdayOnly: true },
  { id: 'magazine', label: 'Revista', description: 'Capa, reportagem, programa em lista e cupão de resposta', weddingOnly: true },
];

/**
 * The layout an invitation actually renders with. `Invitation.layout` is a
 * database column that has always defaulted to "centered" — a value no one
 * ever chose — so "centered" (or nothing) means "whatever the template
 * uses", and only an explicit layout id overrides the template.
 */
export function resolveLayout(invitationLayout: string | null | undefined, templateLayout: InviteLayout): InviteLayout {
  return LAYOUTS.some((l) => l.id === invitationLayout) ? (invitationLayout as InviteLayout) : templateLayout;
}
