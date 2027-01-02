import { useEffect, useRef, useState, type FormEvent } from "react";
import { readLoginDraft, saveLoginDraft } from "@/lib/login-draft";
import { validateMozambicanPhone } from "@/lib/phone";
import { phoneProblemText } from "@/lib/signup-problems";

/** How long a number waits for another code (OTP_RESEND_COOLDOWN_S, src/lib/otp.ts, which is server-only). */
const RESEND_WAIT_S = 60;

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
}

/**
 * Logging in on the shared app: the phone, then the code it gets by
 * WhatsApp. `onSignedIn` runs once the session is set. Coming back to a page
 * the phone reloaded finds the code step again while that code works.
 */
export function useCodeSignIn({ phone, setPhone, onSignedIn }: { phone: string; setPhone: (phone: string) => void; onSignedIn: () => void }) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [phoneProblem, setPhoneProblem] = useState<string | null>(null);
  // Seconds before the code step offers another code.
  const [resendWait, setResendWait] = useState(RESEND_WAIT_S);
  const checking = useRef(false);

  // After mounting, not in useState: the server has no draft to draw.
  useEffect(() => {
    const draft = readLoginDraft();
    if (!draft) return;
    setPhone(draft.phone);
    /* eslint-disable react-hooks/set-state-in-effect */
    setResendWait(Math.max(0, Math.ceil(RESEND_WAIT_S - (Date.now() - draft.codeSentAt) / 1000)));
    setStep("code");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, on arriving

  const request = async (): Promise<boolean> => {
    const { ok, data } = await postJson("/api/auth/code/send", { phone });
    if (!ok) {
      setError(String(data.error ?? "Não foi possível enviar o código."));
      return false;
    }
    setInfo(String(data.message ?? "Enviámos um código por WhatsApp."));
    saveLoginDraft({ phone, codeSentAt: Date.now() });
    return true;
  };

  const sendCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateMozambicanPhone(phone).valid) {
      setPhoneProblem(phoneProblemText(phone));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (await request()) {
        setCode("");
        setResendWait(RESEND_WAIT_S);
        setStep("code");
      }
    } catch {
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
      const { ok, status, data } = await postJson("/api/auth/code/verify", { phone, code });
      if (ok) {
        saveLoginDraft(null);
        onSignedIn();
        return;
      }
      setError(String(data.error ?? "Código inválido."));
      // A wrong code is typed again from the start; one we couldn't check stays, to try again.
      if (status < 500) setCode("");
    } catch {
      setError("Ocorreu um erro de rede.");
    }
    checking.current = false;
    setLoading(false);
  };

  const verify = (e?: FormEvent) => {
    e?.preventDefault();
    return checkCode(code);
  };

  /** The sixth digit goes ahead by itself, as when signing up. */
  const typeCode = (value: string) => {
    setCode(value);
    return checkCode(value);
  };

  /** For ResendButton: the seconds to wait before the next one. */
  const resend = async (): Promise<number | null> => {
    setError(null);
    await request().catch(() => setError("Ocorreu um erro de rede."));
    return RESEND_WAIT_S;
  };

  const typePhone = (value: string) => {
    setPhone(value);
    setPhoneProblem(null);
  };

  const changeNumber = () => {
    saveLoginDraft(null);
    setStep("phone");
    setCode("");
    setError(null);
    setInfo(null);
  };

  return { step, code, setCode: typeCode, loading, error, info, phoneProblem, typePhone, sendCode, verify, resend, resendWait, changeNumber };
}
