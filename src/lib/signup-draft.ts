import type { SignupInput } from "@/lib/signup";

/**
 * What someone typed at /criar-conta, kept in their own browser so leaving to
 * read the code on WhatsApp (or the phone closing the page meanwhile) doesn't
 * lose it. localStorage, not sessionStorage: coming back may open a new tab.
 * Never the code itself, and only for an hour.
 */
export interface SignupDraft {
  details: SignupInput;
  /** They typed the link name themselves, so it no longer follows their name. */
  handleEdited: boolean;
  /** When the last code was sent; null while still filling in the details. */
  codeSentAt: number | null;
}

const KEY = "vitana.signupDraft";
const KEEP_MS = 60 * 60 * 1000;
/** As long as a code is valid (OTP_EXPIRY_MS, src/lib/otp.ts, which is server-only). */
const CODE_VALID_MS = 5 * 60 * 1000;

export function saveSignupDraft(draft: SignupDraft) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch {
    // Storage blocked or full: the form works as before, just without a draft.
  }
}

export function clearSignupDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
}

export function readSignupDraft(): SignupDraft | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw) return null;
    if (typeof raw.savedAt !== "number" || Date.now() - raw.savedAt > KEEP_MS) {
      clearSignupDraft();
      return null;
    }
    const text = (v: unknown) => (typeof v === "string" ? v : "");
    const d = raw.details ?? {};
    return {
      details: { name: text(d.name), phone: text(d.phone), email: text(d.email), handle: text(d.handle) },
      handleEdited: raw.handleEdited === true,
      codeSentAt: typeof raw.codeSentAt === "number" ? raw.codeSentAt : null,
    };
  } catch {
    return null;
  }
}

/** Whether the code sent then can still be typed in. */
export function codeStillValid(codeSentAt: number | null): boolean {
  return codeSentAt !== null && Date.now() - codeSentAt < CODE_VALID_MS;
}
