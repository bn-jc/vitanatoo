import { useRef, useState, type FormEvent } from "react";

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
}

/**
 * Logging in on the shared app: the phone, then the code it gets by
 * WhatsApp. `onSignedIn` runs once the session is set.
 */
export function useCodeSignIn({ phone, onSignedIn }: { phone: string; onSignedIn: () => void }) {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const checking = useRef(false);

  const request = async (): Promise<boolean> => {
    const { ok, data } = await postJson("/api/auth/code/send", { phone });
    if (!ok) {
      setError(String(data.error ?? "Não foi possível enviar o código."));
      return false;
    }
    setInfo(String(data.message ?? "Enviámos um código por WhatsApp."));
    return true;
  };

  const sendCode = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (await request()) {
        setCode("");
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
    return 60;
  };

  const changeNumber = () => {
    setStep("phone");
    setCode("");
    setError(null);
    setInfo(null);
  };

  return { step, code, setCode: typeCode, loading, error, info, sendCode, verify, resend, changeNumber };
}
