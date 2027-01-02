import type { Invitation } from "./invitation-model";
import { invitationType } from "./invitation-types";
import { showsRegistrySection } from "./registry-entries";

/**
 * The ids of the invitation's scrollable sections, in page order, as the
 * navigation and the "next section" arrows step through them. A birthday
 * has no couple section (src/lib/invitation-types.ts).
 */
export function orderedInviteSections(inv: Invitation): string[] {
  const list: string[] = invitationType(inv) === "birthday" ? ['hero'] : ['hero', 'couple-intro'];

  if (inv.showStory) list.push('story');
  if (inv.showProgram && inv.programItems && inv.programItems.length > 0) list.push('program');
  if (inv.showGallery && inv.galleryImages && inv.galleryImages.length > 0) list.push('gallery');
  if (inv.showVideo && inv.videoUrl) list.push('video');
  list.push('rsvp');
  const gifts = showsRegistrySection(inv) ? ['registry'] : [];
  const messages = inv.showGuestbook ? ['messages'] : [];
  list.push(...(inv.giftsFirst ? [...gifts, ...messages] : [...messages, ...gifts]));

  return list;
}

/** The section after `currentId`, or null when it's the last one (or not shown). */
export function nextInviteSection(sections: string[], currentId: string): string | null {
  const i = sections.indexOf(currentId);
  return i !== -1 && i < sections.length - 1 ? sections[i + 1] : null;
}
