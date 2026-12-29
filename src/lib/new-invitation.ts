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

// What's typed, for as long as the wizard is open: a phone short of memory
// reloads the page when they come back to it from another app. In the tab's
// own storage, and gone once they leave the wizard or create the invitation.
const DRAFT_KEY = "vitana.newInvitationDraft";

export interface WizardDraft {
  /** The address it was started from (`?tipo=…`): another one starts afresh. */
  from: string;
  details: InvitationDetails;
  picked: string | null;
}

export function keepDraft(draft: WizardDraft | null) {
  try {
    if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage is off: a reload starts again.
  }
}

export function readDraft(from: string): WizardDraft | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null") as WizardDraft | null;
    return draft?.from === from ? draft : null;
  } catch {
    return null;
  }
}

// An invitation made before having an account (/criar-convite): kept in their
// own browser while they create one (the code by WhatsApp may come back to
// another tab, so not the tab's storage), or come back another day. Only what
// they typed: names and date. Gone once it's saved in their account.
const READY_KEY = "vitana.readyInvitation";
const READY_FOR_MS = 7 * 24 * 60 * 60 * 1000;

/** Where signing up or logging in goes on to, to save the invitation kept in this browser. */
export const SAVE_READY_PATH = "/dashboard/new?guardar=1";

export interface ReadyInvitation {
  /** The address it was started from, as in WizardDraft. */
  from: string;
  details: InvitationDetails;
  templateId: string;
}

export function keepReady(ready: ReadyInvitation | null) {
  try {
    if (ready) localStorage.setItem(READY_KEY, JSON.stringify({ ...ready, savedAt: Date.now() }));
    else localStorage.removeItem(READY_KEY);
  } catch {
    // Storage is off: they fill it in again once they have the account.
  }
}

export function readReady(): ReadyInvitation | null {
  try {
    const raw = JSON.parse(localStorage.getItem(READY_KEY) ?? "null");
    if (!raw || typeof raw.savedAt !== "number" || Date.now() - raw.savedAt > READY_FOR_MS) return null;
    const { from, templateId, details: d } = raw;
    const texts = [from, templateId, d?.brideName, d?.groomName, d?.honoreeName, d?.honoreeAge, d?.eventDate];
    if (!texts.every((t) => typeof t === "string") || (d.type !== "wedding" && d.type !== "birthday")) return null;
    return { from, templateId, details: d };
  } catch {
    return null;
  }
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
