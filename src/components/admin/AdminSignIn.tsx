"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import AuthHeading from "@/components/auth/AuthHeading";
import AuthSubmitButton from "@/components/auth/AuthSubmitButton";

/** /admin signed out: the admin key (ADMIN_SECRET), once per browser for 12 hours. */
export default function AdminSignIn() {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret }) });
      if (res.ok) {
        router.refresh();
        return;
      }
      setError((await res.json().catch(() => ({}))).error ?? "Não foi possível entrar.");
    } catch {
      setError("Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  return (
    <div className="auth-card anim-up glow" style={{ maxWidth: 440 }}>
      <AuthHeading title="Administração" titleSize="2rem" subtitle={<>Entre em <Link href="/login?next=/admin" style={{ color: "hsl(var(--p))", fontWeight: 700 }}>/login</Link> com um número de administrador, ou escreva a chave de administração (ADMIN_SECRET).</>} />
      {error && <AuthAlert message={error} />}
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div className="field">
          <label className="label" htmlFor="admin-secret">Chave</label>
          <div className="input-wrap"><KeyRound className="input-icon" size={17} />
            <input id="admin-secret" type="password" autoComplete="current-password" required className="input" value={secret} onChange={(e) => setSecret(e.target.value)} />
          </div>
        </div>
        <AuthSubmitButton loading={loading} disabled={!secret}>Entrar</AuthSubmitButton>
      </form>
    </div>
  );
}
