"use client";
import React, { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { changePassword } from "@/lib/users";
import { useToast } from "@/components/ui/Toast";

const FIELDS = [
  ["current", "Palavra-passe atual", "current-password"],
  ["next", "Nova palavra-passe", "new-password"],
  ["confirm", "Repetir a nova palavra-passe", "new-password"],
] as const;

type Field = (typeof FIELDS)[number][0];

/**
 * The profile page's "Mudar Palavra-passe" card (POST /api/auth/password).
 * Only for a couple's own instance: the shared app (`platform`) has no
 * passwords, so the profile page doesn't render it there.
 */
export function ChangePasswordCard() {
  const { success } = useToast();
  const [pw, setPw] = useState<Record<Field, string>>({ current: "", next: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next.trim().length < 6) { setError("A nova palavra-passe deve ter pelo menos 6 caracteres."); return; }
    if (pw.next !== pw.confirm) { setError("As duas palavras-passe novas não são iguais."); return; }
    setSaving(true);
    const err = await changePassword(pw.current, pw.next);
    setSaving(false);
    if (err) { setError(err); return; }
    setPw({ current: "", next: "", confirm: "" });
    setError(null);
    success("Palavra-passe alterada. Use a nova da próxima vez que entrar.");
  };

  return (
    <div className="auth-card anim-up" style={{ marginTop: "1.5rem" }}>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: "0 0 1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Lock size={18} /> Mudar Palavra-passe
      </h3>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {FIELDS.map(([key, label, autoComplete]) => (
          <div className="field" key={key}>
            <label className="label" htmlFor={`pw-${key}`}>{label}</label>
            <div className="input-wrap">
              <Lock className="input-icon" size={17} />
              <input
                id={`pw-${key}`} type="password" className="input" required autoComplete={autoComplete}
                value={pw[key]}
                onChange={e => { setPw(p => ({ ...p, [key]: e.target.value })); setError(null); }}
              />
            </div>
          </div>
        ))}
        {error && <div role="alert" style={{ color: "hsl(var(--error))", fontSize: "0.85rem", fontWeight: 500 }}>⚠️ {error}</div>}
        <button type="submit" className="btn btn-primary" style={{ color: "white", width: "100%" }} disabled={saving}>
          {saving ? <Loader2 className="spin" size={18} /> : "Mudar Palavra-passe"}
        </button>
      </form>
    </div>
  );
}
