/**
 * What the two steps of creating an invitation ask (InvitationWizard), and
 * the invitation they make: the answers, with the template's own defaults for
 * everything else.
 */
import { newInvitationDefaults, type Invitation } from "@/lib/invitations";
import { HONOREE_AGE_MAX, birthdayInvitationDefaults, birthdayRsvpDeadline, type HonoreePronoun, type InvitationType } from "@/lib/invitation-types";
import { templateStart } from "@/lib/template-setup";

export interface InvitationDetails {
  type: InvitationType;
  brideName: string;
  groomName: string;
  honoreeName: string;
  honoreePronoun: HonoreePronoun | null;
  /** As typed; blank is allowed. */
  honoreeAge: string;
  eventDate: string;
}

/** The age as a number, or null when it's blank or not one. */
export function parsedAge(age: string): number | null {
  const n = Number(age);
  return age.trim() && Number.isInteger(n) && n >= 1 && n <= HONOREE_AGE_MAX ? n : null;
}

export function newInvitation(d: InvitationDetails, templateId: string): Partial<Invitation> {
  const event = { eventDate: d.eventDate, status: "PUBLISHED" as const };
  if (d.type === "birthday") {
    return {
      ...birthdayInvitationDefaults({ honoreeName: d.honoreeName, honoreePronoun: d.honoreePronoun ?? "ela", honoreeAge: parsedAge(d.honoreeAge), hostsLine: "", honoreeRelation: null, templateId }),
      ...event,
      rsvpDeadlineDate: birthdayRsvpDeadline(d.eventDate),
    };
  }
  const brideName = d.brideName.trim(), groomName = d.groomName.trim();
  return {
    title: `${groomName} & ${brideName}`,
    brideName, groomName,
    ...templateStart(templateId),
    ...event,
    // No photos yet: the template's own look, never a stranger's wedding.
    brideImage: "", groomImage: "", splashImage: "", storyImage: "", galleryImages: [], showGallery: false, showVideo: false,
  };
}

// The step-2 preview (/onboarding/preview) is another document in an iframe.
// It reads the invitation from the tab's own storage: no names in an address,
// which would end up in logs, and nothing saved until it's really created.
const PREVIEW_KEY = "vitana.newInvitationPreview";

export function showInPreview(d: InvitationDetails, templateId: string) {
  try {
    const data = newInvitation(d, templateId);
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify({ ...newInvitationDefaults(data), ...data, id: "preview", slug: "preview" }));
  } catch {
    // Storage is off (private mode): the preview stays empty, and the pictures below still show the template.
  }
}

/** The stored invitation as text (stable between reads), or null. */
export function readPreview(): string | null {
  try {
    return sessionStorage.getItem(PREVIEW_KEY);
  } catch {
    return null;
  }
}

/** Calls back when the page around the preview changes what it shows. */
export function onPreviewChange(changed: () => void) {
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}
