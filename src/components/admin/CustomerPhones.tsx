"use client";
import { useState } from "react";
import { Phone, Plus, X } from "lucide-react";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { useCustomerPhones } from "@/hooks/admin/useCustomerPhones";
import { formatPhone } from "./format-phone";

const muted = { fontSize: "0.85rem", color: "hsl(var(--fg2))" } as const;
const chip = { display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.3rem 0.7rem", borderRadius: "999px", background: "hsl(var(--border) / 0.4)", fontSize: "0.85rem", whiteSpace: "nowrap" } as const;

/** The numbers that log in to a customer's account: their own, and others added here (the other partner's, say). */
export default function CustomerPhones({ customer: c, onChanged }: {
  customer: { id: string; name: string | null; phone: string; extraPhones: string[] };
  onChanged: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState<ConfirmModalState | null>(null);
  const phones = useCustomerPhones(c.id, onChanged);
  const who = c.name || "este cliente";

  const close = () => { setAdding(false); setValue(""); phones.clearError(); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await phones.add(value)) close();
  };

  const askRemove = (phone: string) => setConfirm({
    show: true,
    title: "Retirar número?",
    description: `O ${formatPhone(phone)} deixa de entrar na conta de ${who}. Todos os que têm a sessão aberta nesta conta terão de entrar de novo.`,
    confirmText: "Retirar",
    onConfirm: () => { setConfirm(null); void phones.remove(phone); },
  });

  const askMain = (phone: string) => setConfirm({
    show: true,
    tone: "primary",
    icon: Phone,
    title: "Mudar o número principal?",
    description: `A conta de ${who} passa a ser do ${formatPhone(phone)}. O ${formatPhone(c.phone)} continua a entrar até o retirar. Todos os que têm a sessão aberta nesta conta terão de entrar de novo.`,
    confirmText: "Tornar principal",
    onConfirm: () => { setConfirm(null); void phones.makeMain(phone); },
  });

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
        <span style={{ ...muted, fontWeight: 600 }}>Números que entram</span>
        <span style={chip}>{formatPhone(c.phone)}{c.extraPhones.length > 0 && <span style={{ ...muted, fontSize: "0.75rem" }}>principal</span>}</span>
        {c.extraPhones.map((phone) => (
          <span key={phone} style={{ ...chip, flexWrap: "wrap", maxWidth: "100%", borderRadius: "1rem", paddingBlock: 0, paddingRight: "0.15rem" }}>
            {formatPhone(phone)}
            <button type="button" aria-label={`Tornar ${formatPhone(phone)} o número principal`} disabled={phones.saving} onClick={() => askMain(phone)}
              style={{ minHeight: 32, padding: "0 0.4rem", border: "none", cursor: "pointer", fontSize: "0.75rem", fontWeight: 600, textDecoration: "underline", color: "hsl(var(--p))" }}>
              Tornar principal
            </button>
            <button type="button" aria-label={`Retirar ${formatPhone(phone)}`} disabled={phones.saving} onClick={() => askRemove(phone)}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, border: "none", borderRadius: "50%", cursor: "pointer", color: "hsl(var(--fg2))" }}>
              <X size={14} />
            </button>
          </span>
        ))}
        {!adding && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(true)} style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", width: "auto" }}>
            <Plus size={14} /> Adicionar número
          </button>
        )}
      </div>
      {adding && (
        <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.4rem" }}>
          <label htmlFor={`phone-${c.id}`} style={muted}>Quem tiver este número entra na conta de {who}, por código de WhatsApp, e pode fazer tudo nela.</label>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <input id={`phone-${c.id}`} type="tel" className="input" autoFocus placeholder="84 000 0000" value={value} onChange={(e) => setValue(e.target.value)}
              style={{ flex: "1 1 10rem", width: "100%", minWidth: 0, maxWidth: "16rem", padding: "0.4rem 0.75rem" }} />
            <button type="submit" className="btn btn-primary btn-sm" style={{ color: "white", width: "auto" }} disabled={phones.saving || !value.trim()}>
              {phones.saving ? "A guardar…" : "Adicionar"}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" style={{ width: "auto" }} disabled={phones.saving} onClick={close}>Cancelar</button>
          </div>
        </form>
      )}
      {phones.error && <p role="alert" style={{ color: "hsl(var(--error))", fontSize: "0.85rem", margin: 0 }}>{phones.error}</p>}
      {/* Out of the card, whose blur would trap a fixed dialog inside it. */}
      <Portal><ConfirmModal confirmModal={confirm} onCancel={() => setConfirm(null)} /></Portal>
    </div>
  );
}
