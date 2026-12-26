"use client";
import { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { formatPhone, type AdminCustomer } from "@/lib/admin-customers";
import { muted, primaryButton, problemStyle, rowButton } from "./admin-styles";

const nameOf = (c: AdminCustomer) => c.name || formatPhone(c.phone);

/** "Mover para outro cliente" on an invitation in /admin: pick whose account it goes to, then confirm. */
export default function MoveInvitation({ invitationId, title, owner, customers, onMoved }: {
  invitationId: string;
  title: string;
  owner: AdminCustomer;
  /** Every customer, to pick from. */
  customers: AdminCustomer[];
  /** Told who got it, once it's done. */
  onMoved: (to: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [toId, setToId] = useState("");
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const others = customers.filter((c) => c.id !== owner.id);
  const to = others.find((c) => c.id === toId);

  const move = async () => {
    if (!to) return;
    setMoving(true);
    setError(null);
    const res = await fetch(`/api/admin/invitations/${invitationId}/move`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ customerId: to.id }),
    }).catch(() => null);
    if (res?.ok) await onMoved(nameOf(to));
    else setError((await res?.json().catch(() => null))?.error ?? "Ocorreu um erro de rede.");
    setMoving(false);
  };

  if (!open) return <button type="button" className="admin-text-button" style={{ paddingLeft: 0 }} onClick={() => setOpen(true)}>Mover para outro cliente</button>;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem", width: "100%", paddingTop: "0.5rem" }}>
      {others.length === 0 ? (
        <p style={{ ...muted, margin: 0 }}>Ainda não há outro cliente. Crie primeiro a conta dele, em Criar cliente.</p>
      ) : (
        <>
          <label htmlFor={`move-${invitationId}`} style={muted}>Mover para a conta de</label>
          <select id={`move-${invitationId}`} className="input" autoFocus style={{ width: "100%", maxWidth: "26rem", minHeight: 44, padding: "0.4rem 1rem", fontSize: "0.9rem", textOverflow: "ellipsis" }}
            value={toId} disabled={moving} onChange={(e) => { setToId(e.target.value); setError(null); }}>
            <option value="">Escolha o cliente</option>
            {others.map((c) => <option key={c.id} value={c.id}>{nameOf(c)} · {formatPhone(c.phone)}</option>)}
          </select>
        </>
      )}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {others.length > 0 && (
          <button type="button" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={!to || moving} onClick={() => setAsking(true)}>
            {moving ? "A mover…" : "Mover convite"}
          </button>
        )}
        <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={moving} onClick={() => { setOpen(false); setToId(""); setError(null); }}>Cancelar</button>
      </div>
      {error && <p role="alert" style={problemStyle}>{error}</p>}
      <Portal>
        <ConfirmModal onCancel={() => setAsking(false)} confirmModal={to ? {
          show: asking,
          tone: "primary",
          icon: ArrowRightLeft,
          title: "Mover o convite?",
          description: `"${title}" passa para a conta de ${nameOf(to)}, com os convidados, as mesas, as mensagens e as fotos. Deixa de aparecer na conta de ${nameOf(owner)}. Os links já enviados continuam a funcionar.`,
          note: to.planId || to.isAdmin ? undefined : `${nameOf(to)} ainda não tem plano: não pode publicar nem enviar mensagens até lhe dar um.`,
          confirmText: "Mover",
          onConfirm: () => void move(),
        } : null} />
      </Portal>
    </div>
  );
}
