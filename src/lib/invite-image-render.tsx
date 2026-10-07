import type { InviteImageData } from "@/lib/invite-image";
import { CARD_SIZE, renderCard } from "@/lib/rsvp-card-render";

/** The image invite is drawn as the confirmation card, at its size. */
export const INVITE_IMAGE_SIZE = CARD_SIZE;

/** Renders a guest's image invite (src/lib/invite-image.ts) to PNG bytes. */
export function renderInviteImage(data: InviteImageData): Promise<Buffer> {
  return renderCard(data.card, data.invite);
}
