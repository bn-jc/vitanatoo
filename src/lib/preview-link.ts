import { eventPathSegment } from "@/lib/customer-handle";
/**
 * The second path segment of an invitation's preview link (an unpersonalized
 * view of it, for the owner to send to the other partner or anyone else
 * before publishing): "preview-" plus the invitation's own random
 * `previewCode`, e.g. `/sabado/preview-yeuejhjs`. The code is there so the
 * invitation's details can't be read by anyone who guesses the event slug.
 * Guest slugs always end in a random code too (see generateUniqueGuestSlug()),
 * so they can't land on this.
 */
export function previewGuestSlug(previewCode: string): string {
  return `preview-${previewCode}`;
}

/** The invitation's preview page, e.g. `/sabado/preview-yeuejhjs`. */
export function invitePreviewPath(inv: { slug?: string | null; ownerHandle?: string | null; previewCode?: string | null }): string {
  return `/${eventPathSegment(inv)}/${previewGuestSlug(inv.previewCode ?? "")}`;
}
