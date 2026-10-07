import type { InviteImageData } from "@/lib/invite-image";
import { CARD_SIZE, renderCard } from "@/lib/rsvp-card-render";
import { renderSealInvite } from "@/lib/invite-image-seal-render";

/** Both styles are drawn at the confirmation card's size. */
export const INVITE_IMAGE_SIZE = CARD_SIZE;

/** Renders a guest's image invite (src/lib/invite-image.ts) to PNG bytes, in its style. */
export function renderInviteImage(data: InviteImageData): Promise<Buffer> {
  return data.style === "seal" ? renderSealInvite(data.seal) : renderCard(data.card, data.invite);
}
