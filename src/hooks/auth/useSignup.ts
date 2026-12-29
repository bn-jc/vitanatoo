import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SignupField, SignupProblems } from "@/lib/signup";
import { clearSignupDraft, codeStillValid, readSignupDraft, saveSignupDraft } from "@/lib/signup-draft";
import { trackOnboarding } from "@/lib/posthog-client";

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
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
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const checkSeq = useRef(0);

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
      setProblems((p) => ({
        ...p,
        handle: details.handle && data.handle ? String(data.handle) : p.handle,
        phone: data.phone ? String(data.phone) : p.phone,
      }));
    }, 400);
    return () => clearTimeout(timer);
  }, [details.name, details.handle, details.phone, handleEdited]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await postJson("/api/auth/signup/start", details);
      if (ok) {
        setCode("");
        setCodeSentAt(Date.now());
        setStep("code");
      } else {
        if (data.problems) setProblems(data.problems as SignupProblems);
        setError(String(data.error ?? "Não foi possível enviar o código."));
      }
    } catch {
      setError("Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const verify = async (e?: FormEvent) => {
    e?.preventDefault();
    if (code.length !== 6) return;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await postJson("/api/auth/signup/verify", { ...details, code });
      if (ok) {
        clearSignupDraft();
        trackOnboarding("account_created");
        onSignedUp();
        return;
      }
      if (data.problems) {
        setProblems(data.problems as SignupProblems);
        setCodeSentAt(null);
        setStep("details");
      }
      setError(String(data.error ?? "Não foi possível criar a conta."));
    } catch {
      setError("Ocorreu um erro de rede.");
    }
    setLoading(false);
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

  return { details, set, problems, suggestions, handleFree, pickHandle, step, code, setCode, loading, error, sendCode, verify, resend, back };
}
