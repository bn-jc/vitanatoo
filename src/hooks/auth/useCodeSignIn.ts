import { useState, type FormEvent } from "react";

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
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

  const verify = async (e?: FormEvent) => {
    e?.preventDefault();
    if (code.length !== 6) return;
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await postJson("/api/auth/code/verify", { phone, code });
      if (ok) {
        onSignedIn();
        return;
      }
      setError(String(data.error ?? "Código inválido."));
    } catch {
      setError("Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  /** For ResendButton: the seconds to wait before the next one. */
  const resend = async (): Promise<number | null> => {
    setError(null);
    await request().catch(() => setError("Ocorreu um erro de rede."));
    return 60;
  };

  /** Straight to the code step, for a code handed over by us (TEMPORARY, until vitana_codigo is approved). */
  const haveCode = () => {
    if (!phone.trim()) {
      setError("Escreva primeiro o seu número.");
      return;
    }
    setError(null);
    setInfo("Escreva o código de 6 dígitos que recebeu.");
    setCode("");
    setStep("code");
  };

  const changeNumber = () => {
    setStep("phone");
    setCode("");
    setError(null);
    setInfo(null);
  };

  return { step, code, setCode, loading, error, info, sendCode, verify, resend, changeNumber, haveCode };
}
