"use client";
import { useEffect, useState } from "react";
import { Copy, KeyRound } from "lucide-react";

/**
 * TEMPORARY: remove once Meta approves `vitana_codigo` (with admin-auth.ts).
 *
 * "Gerar código de entrada" in /admin's customer list: a fresh login code,
 * shown here to hand over by phone or our own WhatsApp, with a ready
 * message and how long it has left. Each new one replaces the last.
 */
export default function LoginCodeButton({ customerId, customerName, siteUrl }: { customerId: string; customerName: string | null; siteUrl: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!code) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [code]);

  const generate = async () => {
    setLoading(true);
    setError(null);
    setCopied(false);
    const res = await fetch(`/api/admin/customers/${customerId}/login-code`, { method: "POST" }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) {
      setCode(data.code);
      setExpiresAt(Date.now() + data.expiresInMinutes * 60_000);
      setNow(Date.now());
    } else {
      setError(data.error ?? "Erro ao gerar o código.");
    }
    setLoading(false);
  };

  const secondsLeft = Math.max(0, Math.round((expiresAt - now) / 1000));
  const expired = code !== null && secondsLeft === 0;

  const copy = async () => {
    if (!code) return;
    const first = customerName?.split(" ")[0];
    const text = `Olá${first ? ` ${first}` : ""}! O seu código de entrada no Vitana.rsvp é ${code}.\n\nAbra ${siteUrl}/login, escreva o seu número e toque em «Já tenho um código». O código é válido durante 5 minutos.`;
    await navigator.clipboard?.writeText(text).catch(() => null);
    setCopied(true);
  };

  return (
    <div style={{ display: "grid", gap: "0.4rem", justifyItems: "end" }}>
      {code && !expired ? (
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
          <span aria-label="Código de entrada" style={{ fontFamily: "ui-monospace, monospace", fontSize: "1.35rem", fontWeight: 700, letterSpacing: "0.18em" }}>{code}</span>
          <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}</span>
          <button type="button" className="btn btn-ghost" onClick={copy} style={{ padding: "0.35rem 0.8rem", fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
            <Copy size={13} /> {copied ? "Copiado" : "Copiar mensagem"}
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-ghost" onClick={generate} disabled={loading} style={{ padding: "0.45rem 0.9rem", fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
          <KeyRound size={14} /> {loading ? "A gerar…" : expired ? "Código expirou · gerar outro" : "Gerar código de entrada"}
        </button>
      )}
      {error && <span role="alert" style={{ fontSize: "0.78rem", color: "hsl(var(--error))" }}>{error}</span>}
    </div>
  );
}
