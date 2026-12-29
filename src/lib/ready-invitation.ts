import type { InvitationDetails } from "@/lib/new-invitation";

// An invitation made before having an account (/criar-convite): kept in their
// own browser while they create one (the code by WhatsApp may come back to
// another tab, so not the tab's storage), or come back another day. Only what
// they typed: names and date. Gone once it's saved in their account.
const READY_KEY = "vitana.readyInvitation";
const READY_FOR_MS = 7 * 24 * 60 * 60 * 1000;

/** Back to it, on the template step. */
export const CONTINUE_READY_PATH = "/criar-convite?passo=modelo";

/** Where signing up or logging in goes on to, to save the invitation kept in this browser. */
export const SAVE_READY_PATH = "/dashboard/new?guardar=1";

export interface ReadyInvitation {
  /** The address it was started from, as in WizardDraft. */
  from: string;
  details: InvitationDetails;
  templateId: string;
}

/** How it's called to its owner: "Marco & Sofia", "Aniversário da Kiara". */
export function readyName({ details: d }: ReadyInvitation): string {
  return d.type === "birthday" ? `Aniversário ${d.honoreePronoun === "ele" ? "do" : "da"} ${d.honoreeName.trim()}` : `${d.groomName.trim()} & ${d.brideName.trim()}`;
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
