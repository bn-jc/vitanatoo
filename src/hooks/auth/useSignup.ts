import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SignupField, SignupProblems } from "@/lib/signup";
import { validateMozambicanPhone } from "@/lib/phone";
import { validateEmail, validateName } from "@/lib/validation";
import { clearSignupDraft, codeStillValid, readSignupDraft, saveSignupDraft } from "@/lib/signup-draft";
import { codeProblemReason, phoneProblemText, signupProblemReasons, typedProblemReasons, type SignupProblemReason } from "@/lib/signup-problems";
import { trackOnboarding, trackSignupProblem } from "@/lib/posthog-client";

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
}

/** How long a number waits for another code (OTP_RESEND_COOLDOWN_S, src/lib/otp.ts, which is server-only). */
const RESEND_WAIT_S = 60;

/** The form's fields, from top to bottom. */
const FIELD_ORDER: SignupField[] = ["name", "phone", "email", "handle"];

/** What's missing or wrong in what they typed, before asking the server. The link name has its own check. */
function detailsProblems({ name, phone, email }: { name: string; phone: string; email: string }): SignupProblems {
  const problems: SignupProblems = {};
  const nameProblem = name.trim() ? validateName(name) : "Escreva o seu nome.";
  if (nameProblem) problems.name = nameProblem;
  if (!validateMozambicanPhone(phone).valid) problems.phone = phoneProblemText(phone);
  const emailProblem = email.trim() ? validateEmail(email) : "Escreva o seu e-mail.";
  if (emailProblem) problems.email = emailProblem;
  return problems;
}

/**
 * Signing up on the shared app (/criar-conta): the details, checked live
 * (whether the link name is free, with suggestions, and whether the phone
 * already has an account), then the WhatsApp code that creates the account.
 * The link name follows the person's name until they type their own.
 * What they typed is kept in their browser (src/lib/signup-draft.ts): coming
 * back finds it filled in, at the code step while the code sent still works.
 */
export function useSignup({ onSignedUp }: { onSignedUp: () => void }) {
  const [details, setDetails] = useState({ name: "", phone: "", email: "", handle: "" });
  const [handleEdited, setHandleEdited] = useState(false);
  const [problems, setProblems] = useState<SignupProblems>({});
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [handleFree, setHandleFree] = useState(false);
  const [step, setStep] = useState<"details" | "code">("details");
  const [codeSentAt, setCodeSentAt] = useState<number | null>(null);
  // Seconds before the code step offers another code.
  const [resendWait, setResendWait] = useState(RESEND_WAIT_S);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The field to go to after a try that couldn't go through; a new object each time.
  const [goTo, setGoTo] = useState<{ field: SignupField } | null>(null);
  const checkSeq = useRef(0);
  const checking = useRef(false);
  const toldWhileTyping = useRef(new Set<string>());

  /** For our statistics, once each: they paused with this wrong. */
  const tellTyping = (found: [SignupField, SignupProblemReason][]) => {
    for (const [field, reason] of found) {
      const key = `${field}:${reason}`;
      if (toldWhileTyping.current.has(key)) continue;
      toldWhileTyping.current.add(key);
      trackSignupProblem(field, reason, "typing");
    }
  };
  const tellRefused = (typed: typeof details, found: SignupProblems, when: "submit" | "code") =>
    signupProblemReasons(typed, found).forEach(([field, reason]) => trackSignupProblem(field, reason, when));

  const set = (field: SignupField, value: string) => {
    if (field === "handle") {
      setHandleEdited(true);
      value = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    }
    setDetails((d) => ({ ...d, [field]: value }));
    setProblems((p) => ({ ...p, [field]: undefined }));
  };

  // After mounting, not in useState: the server has no draft to draw. Declared
  // before the saving effect, which then has the draft's own values to save.
  useEffect(() => {
    const draft = readSignupDraft();
    if (!draft) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setDetails(draft.details);
    setHandleEdited(draft.handleEdited);
    if (codeStillValid(draft.codeSentAt)) {
      setCodeSentAt(draft.codeSentAt);
      setStep("code");
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (Object.values(details).some(Boolean)) saveSignupDraft({ details, handleEdited, codeSentAt });
  }, [details, handleEdited, codeSentAt]);

  // Live check, a moment after typing stops: link name and phone.
  useEffect(() => {
    const seq = ++checkSeq.current;
    const timer = setTimeout(async () => {
      if (!details.name && !details.handle && !details.phone) return;
      const { ok, data } = await postJson("/api/auth/signup/check", details).catch(() => ({ ok: false, status: 0, data: {} as Record<string, unknown> }));
      if (!ok || seq !== checkSeq.current) return;
      const offered = (data.suggestions as string[]) ?? [];
      setSuggestions(offered);
      // Until they type their own, the link name follows their name.
      if (!handleEdited && offered[0] && (!details.handle || data.handle)) {
        setDetails((d) => ({ ...d, handle: offered[0] }));
        return;
      }
      setHandleFree(!!details.handle && !data.handle);
      tellTyping(signupProblemReasons(details, {
        ...(data.phone ? { phone: String(data.phone) } : {}),
        ...(details.handle && data.handle ? { handle: String(data.handle) } : {}),
      }));
      setProblems((p) => ({
        ...p,
        handle: details.handle && data.handle ? String(data.handle) : p.handle,
        phone: data.phone ? String(data.phone) : p.phone,
      }));
    }, 400);
    return () => clearTimeout(timer);
  }, [details.name, details.handle, details.phone, handleEdited]); // eslint-disable-line react-hooks/exhaustive-deps

  // Whoever gives up may never tap "Receber código": say what was wrong once they pause.
  useEffect(() => {
    if (step !== "details") return;
    const timer = setTimeout(() => tellTyping(typedProblemReasons(details)), 2000);
    return () => clearTimeout(timer);
  }, [details, step]);

  /** Says what's wrong under each field and goes to the first of them. */
  const showProblems = (found: SignupProblems) => {
    setProblems(found);
    const field = FIELD_ORDER.find((f) => found[f]);
    if (field) setGoTo({ field });
  };

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    const missing = detailsProblems(details);
    if (Object.keys(missing).length > 0) {
      tellRefused(details, missing, "submit");
      showProblems(missing);
      return;
    }
    setLoading(true);
    try {
      let send = details;
      if (!send.handle) {
        // Sent before the live check gave them a link name.
        const { ok, status, data } = await postJson("/api/auth/signup/check", details);
        if (!ok) {
          // Ours to sort out, not theirs: no field to fill in.
          trackSignupProblem("code", codeProblemReason(status), "submit");
          setError(String(data.error ?? "Não foi possível enviar o código."));
          setLoading(false);
          return;
        }
        const offered = (data.suggestions as string[] | undefined)?.[0];
        if (!offered) {
          trackSignupProblem("handle", "missing", "submit");
          showProblems({ handle: "Escreva o nome que vai aparecer no link." });
          setLoading(false);
          return;
        }
        send = { ...details, handle: offered };
        setDetails(send);
      }
      const { ok, status, data } = await postJson("/api/auth/signup/start", send);
      if (ok) {
        trackOnboarding("code_sent");
        setCode("");
        setCodeSentAt(Date.now());
        setResendWait(RESEND_WAIT_S);
        setStep("code");
      } else if (status === 429 && typeof data.waitSeconds === "number") {
        // Back from "Corrigir dados" with the same number: the code it got
        // moments ago still works, so on to typing it rather than a refusal.
        setCode("");
        setCodeSentAt(Date.now() - (RESEND_WAIT_S - data.waitSeconds) * 1000);
        setResendWait(data.waitSeconds);
        setStep("code");
      } else {
        if (data.problems) {
          tellRefused(send, data.problems as SignupProblems, "submit");
          showProblems(data.problems as SignupProblems);
        } else {
          trackSignupProblem("code", codeProblemReason(status), "submit");
          setError(String(data.error ?? "Não foi possível enviar o código."));
        }
      }
    } catch {
      trackSignupProblem("code", "network", "submit");
      setError("Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const checkCode = async (code: string) => {
    if (code.length !== 6 || checking.current) return;
    checking.current = true;
    setLoading(true);
    setError(null);
    try {
      const { ok, status, data } = await postJson("/api/auth/signup/verify", { ...details, code });
      if (ok) {
        clearSignupDraft();
        trackOnboarding("account_created");
        onSignedUp();
        return;
      }
      if (data.problems) {
        tellRefused(details, data.problems as SignupProblems, "code");
        setProblems(data.problems as SignupProblems);
        setCodeSentAt(null);
        setStep("details");
      } else trackSignupProblem("code", codeProblemReason(status), "code");
      // A wrong code is typed again from the start; one we couldn't check stays, to try again.
      if (status < 500) setCode("");
      setError(String(data.error ?? "Não foi possível criar a conta."));
    } catch {
      trackSignupProblem("code", "network", "code");
      setError("Ocorreu um erro de rede.");
    }
    checking.current = false;
    setLoading(false);
  };

  const verify = (e?: FormEvent) => {
    e?.preventDefault();
    return checkCode(code);
  };

  /** The sixth digit goes ahead by itself, typed, pasted or filled in by the phone. */
  const typeCode = (value: string) => {
    setCode(value);
    return checkCode(value);
  };

  const resend = async (): Promise<number | null> => {
    const { ok, data } = await postJson("/api/auth/signup/start", details).catch(() => ({ ok: false, status: 0, data: {} as Record<string, unknown> }));
    if (ok) setCodeSentAt(Date.now());
    else setError(String(data.error ?? "Não foi possível enviar o código."));
    return typeof data.waitSeconds === "number" ? data.waitSeconds : 60;
  };

  const back = () => {
    setCodeSentAt(null);
    setStep("details");
    setError(null);
  };

  const pickHandle = (handle: string) => {
    setHandleEdited(true);
    setDetails((d) => ({ ...d, handle }));
    setProblems((p) => ({ ...p, handle: undefined }));
  };

  return { details, set, problems, goTo, handleEdited, suggestions, handleFree, pickHandle, step, code, setCode: typeCode, loading, error, sendCode, verify, resend, resendWait, back };
}
