"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";

/**
 * One invitation's WhatsApp approval in /admin: how many guests it may reach
 * from our number (src/lib/whatsapp-allowance.ts), or not approved yet.
 */
export default function WhatsAppApproval({ invitationId, limit: initialLimit, used }: { invitationId: string; limit: number | null; used: number }) {
  const [limit, setLimit] = useState<number | null>(initialLimit);
  const [draft, setDraft] = useState(initialLimit ? String(initialLimit) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (next: number | null) => {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/invitations/${invitationId}/whatsapp`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ limit: next }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok) {
      setLimit(data.whatsappGuestLimit);
      setDraft(data.whatsappGuestLimit ? String(data.whatsappGuestLimit) : "");
    } else {
      setError(data?.error ?? "Não foi possível guardar.");
    }
    setSaving(false);
  };

  const number = Number(draft);
  const valid = Number.isInteger(number) && number >= 1;
  const changed = valid && number !== limit;
  const id = `wa-limit-${invitationId}`;

  return (
    <div style={{ display: "grid", gap: "0.35rem", width: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.82rem" }}>
        <MessageCircle size={14} aria-hidden />
        {limit === null ? (
          <strong style={{ color: "hsl(var(--warn))" }}>WhatsApp por aprovar</strong>
        ) : (
          <span><strong style={{ color: "hsl(var(--ok))" }}>WhatsApp aprovado</strong> · {used} de {limit} convidados</span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
        <label htmlFor={id} style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Convidados</label>
        <input
          id={id}
          className="input"
          type="number"
          inputMode="numeric"
          min={1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ex: 150"
          style={{ width: "6.5rem", padding: "0.35rem 0.6rem", fontSize: "0.85rem" }}
        />
        <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} disabled={saving || !changed} onClick={() => save(number)}>
          {limit === null ? "Aprovar" : "Guardar"}
        </button>
        {limit !== null && (
          <button type="button" className="btn btn-ghost btn-sm" disabled={saving} onClick={() => save(null)}>
            Retirar
          </button>
        )}
      </div>
      {valid && limit !== null && number < used && (
        <p style={{ margin: 0, fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>Já recebeu {used}: fica sem poder enviar a convidados novos.</p>
      )}
      {error && <p role="alert" style={{ margin: 0, fontSize: "0.8rem", color: "hsl(var(--error))" }}>{error}</p>}
    </div>
  );
}
