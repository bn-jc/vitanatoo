import { codeStillValid, readSignupDraft, saveSignupDraft } from "@/lib/signup-draft";

/**
 * The number a login code was just sent to, kept in their own browser while
 * the code works: reading it means going to WhatsApp, and phones reload a page
 * left in the background. localStorage, as for signing up: coming back may open
 * a new tab. Never the code itself.
 */
const KEY = "vitana.loginDraft";

export interface LoginDraft {
  phone: string;
  codeSentAt: number;
}

export function saveLoginDraft(draft: LoginDraft | null) {
  try {
    if (draft) localStorage.setItem(KEY, JSON.stringify(draft));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is off: a reload starts again.
  }
}

/** The draft while its code can still be typed in, else null. */
export function readLoginDraft(): LoginDraft | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw) return null;
    if (typeof raw.phone === "string" && typeof raw.codeSentAt === "number" && codeStillValid(raw.codeSentAt)) return { phone: raw.phone, codeSentAt: raw.codeSentAt };
  } catch {
    // Not ours to read.
  }
  saveLoginDraft(null);
  return null;
}

/** On from logging in to creating an account: the sign-up form starts with the number they typed. */
export function takePhoneToSignup(phone: string) {
  saveLoginDraft(null);
  const draft = readSignupDraft();
  saveSignupDraft({ details: { name: "", email: "", handle: "", ...draft?.details, phone }, handleEdited: draft?.handleEdited ?? false, codeSentAt: null });
}
