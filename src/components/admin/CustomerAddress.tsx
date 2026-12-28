"use client";
import { useState } from "react";
import { Link2, Pencil } from "lucide-react";
import type { AdminCustomer } from "@/lib/admin-customers";
import { handleProblem } from "@/lib/customer-handle";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { useUnsaved } from "./UnsavedGuard";
import { doneStyle, muted, partHeading, primaryButton, problemStyle, rowButton } from "./admin-styles";

/** The customer's address, the start of all their links, and changing it. Links already sent redirect (src/lib/change-handle.ts). */
export default function CustomerAddress({ customer: c, siteHost, changing, onChanged }: { customer: AdminCustomer; /** "Alterar conta" is on: without it the address only shows. */ changing: boolean; siteHost: string; onChanged: () => Promise<void> }) {
  /** What's typed; null while the address only shows. */
  const [value, setValue] = useState<string | null>(null);
  // The form was open: when it closes, the keyboard goes back to the button that opened it.
  const [returning, setReturning] = useState(false);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const hasInvitations = c.invitations.length > 0;

  const handle = (value ?? "").trim().toLowerCase();

  useUnsaved(c.id, value !== null && handle !== (c.handle ?? ""));

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    if (value === null || saving) return;
    if (handle === c.handle) return setValue(null);
    const problem = handleProblem(handle);
    if (problem) return setError(problem);
    setError(null);
    setAsking(true);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/customers/${c.id}/handle`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ handle }),
    }).catch(() => null);
    if (res?.ok) {
      await onChanged();
      setValue(null);
      setDone(true);
    } else {
      setError((await res?.json().catch(() => null))?.error ?? "Ocorreu um erro de rede.");
    }
    setSaving(false);
  };

  return (
    <div className="admin-part">
      <h4 style={partHeading}>Endereço</h4>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem", justifyItems: "start" }}>
        {value === null ? (
          <>
            <p style={{ margin: 0, minHeight: 44, display: "flex", alignItems: "center", fontWeight: 600, overflowWrap: "anywhere" }}>{c.handle ? `${siteHost}/${c.handle}` : "Sem endereço"}</p>
            {changing && <button type="button" className="btn btn-ghost btn-sm" style={rowButton} autoFocus={returning} onClick={() => { setValue(c.handle ?? ""); setReturning(true); setDone(false); }}>
              <Pencil size={15} /> {c.handle ? "Mudar endereço" : "Dar endereço"}
            </button>}
          </>
        ) : (
          <form onSubmit={ask} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem", width: "100%" }}>
            <label htmlFor={`handle-${c.id}`} style={muted}>O novo endereço, a seguir a <span style={{ overflowWrap: "anywhere" }}>{siteHost}/</span></label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input id={`handle-${c.id}`} className="input" autoFocus autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} value={value}
                aria-invalid={!!error} aria-describedby={error ? `handle-problem-${c.id}` : undefined}
                onChange={(e) => { setValue(e.target.value); setError(null); }} style={{ flex: "1 1 10rem", minWidth: 0, maxWidth: "20rem", minHeight: 44, padding: "0.4rem 1rem" }} />
              <button type="submit" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={!value.trim()} aria-busy={saving}>{saving ? "A guardar…" : "Guardar"}</button>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={saving} onClick={() => { setValue(null); setError(null); }}>Cancelar</button>
            </div>
            {error && <p id={`handle-problem-${c.id}`} role="alert" style={problemStyle}>{error}</p>}
            {hasInvitations && <p style={{ ...muted, margin: 0 }}>Os links dos convites passam a ter o novo endereço. Os que já foram enviados continuam a funcionar.</p>}
          </form>
        )}
        <Portal>
          <ConfirmModal onCancel={() => setAsking(false)} confirmModal={{
            show: asking,
            tone: "primary",
            careful: true,
            icon: Link2,
            title: c.handle ? "Mudar o endereço?" : "Dar este endereço?",
            description: hasInvitations
              ? `Todos os links dos convites de ${c.name || "este cliente"} passam a ter o novo endereço. Os que já foram enviados continuam a funcionar.`
              : `Os convites de ${c.name || "este cliente"} vão ficar neste endereço.`,
            changes: [{ label: "Endereço", from: c.handle ? `${siteHost}/${c.handle}` : "Sem endereço", to: `${siteHost}/${handle}` }],
            confirmText: c.handle ? "Mudar" : "Dar endereço",
            onConfirm: () => void save(),
          }} />
        </Portal>
        {done && value === null && <p role="status" style={doneStyle}>Endereço mudado.{hasInvitations ? " Os links já enviados continuam a funcionar." : ""}</p>}
      </div>
    </div>
  );
}
