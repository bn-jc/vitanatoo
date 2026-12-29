/**
 * The templates a new invitation is offered first: three that suit what's
 * being celebrated, the first already chosen. The others are one tap away,
 * and the template can be changed at any time.
 */
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { HonoreePronoun, InvitationType } from "@/lib/invitation-types";
import { getTemplate, templatesFor, type Template } from "@/lib/templates";

/** From this age a birthday is a teenager's or a grown-up's. */
const GROWN_UP = 13;

export type Celebration =
  | { type: "wedding" }
  | { type: "anniversary" }
  | { type: "birthday"; age: number | null; pronoun: HonoreePronoun | null };

function suggested(event: Celebration): string[] {
  if (event.type === "anniversary") return ["marfim", "album", "portas-do-jardim"];
  if (event.type === "wedding") return ["marfim", "onyx", "portas-do-jardim"];
  const him = event.pronoun === "ele";
  // The playful ones: a storybook, balloons and confetti, stars and a teddy bear.
  if (event.age !== null && event.age < GROWN_UP) return ["livro-de-historias", "festa", him ? "noite-de-festa" : "lilas-ouro-rosa"];
  return ["noite-de-festa", him ? "principe-de-deus" : "lilas-ouro-rosa", "festa"];
}

/** Every template offered for this event: those suggested first, in `first`, then the `rest`.
 * One asked for in the address (`?template=`) leads them. */
export function startingTemplates(event: Celebration, requested?: string | null): { first: Template[]; rest: Template[] } {
  const all = templatesFor(event.type);
  const ids = suggested(event);
  const lead = all.find((t) => t.id === requested);
  const first = [...new Set([...(lead ? [lead.id] : []), ...ids])].slice(0, 3).map(getTemplate);
  return { first, rest: all.filter((t) => !first.includes(t)) };
}

const DEMO_OF = Object.fromEntries(Object.entries(DEMO_INVITATIONS).map(([slug, inv]) => [inv.templateId, slug]));

/** The picker's small picture: the template's cover with "Nome" for the names and no date:
 * the customer's own are in the big one (drawn by scripts/template-thumbs.mjs). An anniversary's are its own: a wedding's say "O casamento de". */
export const templateThumb = (templateId: string, type: InvitationType) => `/demo-art/ecras/modelo-${templateId}${type === "anniversary" ? "-bodas" : ""}.webp`;

/** Two real screens of an invitation on this template (public/demo-art/ecras, drawn by scripts/demo-screens.mjs):
 * its demo's, or, without a demo, ones named after the template. */
export const templateScreens = (templateId: string) => [1, 2].map((n) => `/demo-art/ecras/${DEMO_OF[templateId] ?? templateId}-${n}.webp`);
