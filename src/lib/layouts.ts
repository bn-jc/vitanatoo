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
 * - thread: one drawn thread through the whole page — it ties a heart between
 *   the names, underlines the titles, carries the programme and joins the
 *   sections (weddings only).
 * - candles: a birthday cake — the name on icing that drips over the page, the
 *   age as number candles, the programme as the cake's tiers (birthdays only).
 * - panels: a manga, everything in ink frames cut at a slant with one spot
 *   colour, a frame to each moment of the programme (birthdays only).
 * - pitch: a football match — the name and the age on the back of a shirt laid
 *   on the centre circle, the programme on the tactics board (birthdays only).
 * - toybox: a doll's box — the tray with what comes in it, the programme as a
 *   wardrobe (birthdays only).
 * - trail: the savanna at sunset — the photo in the sun, the programme as an
 *   animal trail (birthdays only).
 * - cloth: a capulana laid out whole — the couple in its medallion, a print for
 *   each moment (weddings only).
 * - vinyl: a gold disc on its plaque, the programme as the tracklist (birthdays
 *   only).
 */
export type InviteLayout = 'classic' | 'editorial' | 'card' | 'regal' | 'magazine' | 'thread' | 'candles' | 'panels' | 'pitch' | 'toybox' | 'trail' | 'cloth' | 'vinyl';

export const LAYOUTS: { id: InviteLayout; label: string; description: string; /** Said instead for a birthday. */ birthdayDescription?: string; /** Only offered for a birthday (it is built around the birthday person's photo). */ birthdayOnly?: boolean; /** Only offered for a wedding. */ weddingOnly?: boolean }[] = [
  { id: 'classic', label: 'Clássico', description: 'Texto centrado e título manuscrito' },
  { id: 'editorial', label: 'Editorial', description: 'Foto de capa em ecrã inteiro, como uma revista' },
  { id: 'card', label: 'Cartão', description: 'Como um convite impresso: título, noivos, data e local juntos', birthdayDescription: 'Como um convite impresso: título, nome, data e local juntos' },
  { id: 'regal', label: 'Real', description: 'A aniversariante em destaque: foto grande em moldura dourada, com coroa', birthdayOnly: true },
  { id: 'magazine', label: 'Revista', description: 'Capa, reportagem, programa em lista e cupão de resposta', weddingOnly: true },
  { id: 'thread', label: 'Fio', description: 'Um fio que dá o nó entre os nomes e segue pela página, de momento em momento', weddingOnly: true },
  { id: 'candles', label: 'Bolo', description: 'O nome sobre a cobertura de um bolo, a idade em velas e o programa em andares', birthdayOnly: true },
  { id: 'panels', label: 'Mangá', description: 'Quadradinhos a tinta, com linhas de velocidade e a festa cena a cena', birthdayOnly: true },
  { id: 'pitch', label: 'Relvado', description: 'O nome e a idade nas costas de uma camisola, sobre o relvado, e a festa num quadro táctico', birthdayOnly: true },
  { id: 'toybox', label: 'Caixa de boneca', description: 'O interior de uma caixa de brinquedo, com a foto num espelho de mão, e a festa num guarda-roupa', birthdayOnly: true },
  { id: 'trail', label: 'Safari', description: 'A savana ao pôr do sol, com a foto no sol, e a festa num trilho de animais', birthdayOnly: true },
  { id: 'cloth', label: 'Capulana', description: 'Uma capulana aberta, com os noivos no medalhão, e um padrão para cada momento', weddingOnly: true },
  { id: 'vinyl', label: 'Disco', description: 'Um disco de ouro na moldura, com a placa gravada, e a festa na lista de faixas', birthdayOnly: true },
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

/** The layouts that are one world from end to end: blocks of one width, their own calendar, mural and answer, no glow behind. */
const WORLDS: InviteLayout[] = ["candles", "panels", "pitch", "toybox", "trail", "cloth", "vinyl"];
export const isWorld = (layout: string | null | undefined): boolean => WORLDS.includes(layout as InviteLayout);

/** The layout to draw for this kind of event: one made only for the other kind gives way to a plain one. */
export function layoutFor(layout: InviteLayout, birthday: boolean): InviteLayout {
  if (birthday && layout === "magazine") return "editorial";
  if (birthday ? layout === "thread" || layout === "cloth" : ["candles", "panels", "pitch", "toybox", "trail", "vinyl"].includes(layout)) return "classic";
  return layout;
}
