"use client";
import { useState } from "react";
import { Phone, Plus } from "lucide-react";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { useCustomerPhones } from "@/hooks/admin/useCustomerPhones";
import { formatPhone, type AdminCustomer } from "@/lib/admin-customers";
import { validateMozambicanPhone } from "@/lib/phone";
import { useUnsaved } from "./UnsavedGuard";
import { doneStyle, muted, partHeading, primaryButton, problemStyle, rowButton } from "./admin-styles";

const line = { display: "flex", alignItems: "center", columnGap: "0.75rem", flexWrap: "wrap", minHeight: 44 } as const;
const number = { fontWeight: 600, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } as const;

/** The numbers that log in to a customer's account: their own, and others added here (the other partner's, say). */
export default function CustomerPhones({ customer: c, changing, onChanged }: { customer: AdminCustomer; /** "Alterar conta" is on: without it the numbers only show. */ changing: boolean; onChanged: () => Promise<void> }) {
  const [adding, setAdding] = useState(false);
  // The form was open: when it closes, the keyboard goes back to the button that opened it.
  const [returning, setReturning] = useState(false);
  const [value, setValue] = useState("");
  const [confirm, setConfirm] = useState<ConfirmModalState | null>(null);
  const phones = useCustomerPhones(c.id, onChanged);
  const who = c.name || "este cliente";

  useUnsaved(c.id, adding && !!value.trim());

  const close = () => { setAdding(false); setValue(""); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const phone = validateMozambicanPhone(value);
    if (!phone.valid) return phones.refuse(phone.error);
    setConfirm({
      show: true,
      tone: "primary",
      careful: true,
      icon: Phone,
      title: `Adicionar o ${formatPhone(phone.cleanPhone)}?`,
      description: `Quem tiver este número passa a entrar na conta de ${who} e pode fazer tudo nela. Confira os algarismos antes de adicionar.`,
      confirmText: "Adicionar",
      onConfirm: () => void phones.add(phone.cleanPhone).then((added) => { if (added) close(); }),
    });
  };

  const askRemove = (phone: string) => setConfirm({
    show: true,
    title: "Retirar número?",
    description: `O ${formatPhone(phone)} deixa de entrar na conta de ${who}. Todos os que têm a sessão aberta nesta conta terão de entrar de novo.`,
    confirmText: "Retirar",
    onConfirm: () => void phones.remove(phone),
  });

  const askMain = (phone: string) => setConfirm({
    show: true,
    tone: "primary",
    careful: true,
    icon: Phone,
    title: "Mudar o número principal?",
    description: `A conta de ${who} passa a ser do ${formatPhone(phone)}. O ${formatPhone(c.phone)} continua a entrar até o retirar. Todos os que têm a sessão aberta nesta conta terão de entrar de novo.`,
    confirmText: "Tornar principal",
    onConfirm: () => void phones.makeMain(phone),
  });

  return (
    <div className="admin-part">
      <h4 style={partHeading}>Números que entram</h4>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.35rem", justifyItems: "start" }}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, width: "100%" }}>
          <li style={line}>
            <span style={number}>{formatPhone(c.phone)}</span>
            {c.extraPhones.length > 0 && <span style={muted}>principal</span>}
          </li>
          {c.extraPhones.map((phone) => (
            <li key={phone} style={line}>
              <span style={number}>{formatPhone(phone)}</span>
              {changing && <span style={{ display: "flex", gap: "0.5rem" }}>
                {!c.isAdmin && (
                  <button type="button" className="admin-text-button" aria-label={`Tornar ${formatPhone(phone)} o número principal`} disabled={phones.saving} onClick={() => askMain(phone)}>Tornar principal</button>
                )}
                <button type="button" className="admin-text-button" aria-label={`Retirar ${formatPhone(phone)}`} disabled={phones.saving} onClick={() => askRemove(phone)}>Retirar</button>
              </span>}
            </li>
          ))}
        </ul>
        {adding ? (
          <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem", width: "100%" }}>
            <label htmlFor={`phone-${c.id}`} style={muted}>Quem tiver este número entra na conta de {who}, por código de WhatsApp, e pode fazer tudo nela.</label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <input id={`phone-${c.id}`} type="tel" className="input" autoFocus placeholder="84 000 0000" value={value} onChange={(e) => { setValue(e.target.value); phones.clear(); }}
                style={{ flex: "1 1 10rem", minWidth: 0, maxWidth: "16rem", minHeight: 44, padding: "0.4rem 1rem" }} />
              <button type="submit" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={phones.saving || !value.trim()}>
                {phones.saving ? "A guardar…" : "Adicionar"}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={phones.saving} onClick={() => { close(); phones.clear(); }}>Cancelar</button>
            </div>
          </form>
        ) : c.isAdmin ? (
          <p style={{ ...muted, margin: 0 }}>
            Esta é uma conta de administração, por isso só entra com o seu próprio número: quem entra nela vê todos os clientes. Para outra pessoa gerir um convite, mova-o para a conta dela.
          </p>
        ) : changing && (
          <button type="button" className="btn btn-ghost btn-sm" style={rowButton} autoFocus={returning} disabled={phones.saving} onClick={() => { phones.clear(); setAdding(true); setReturning(true); }}>
            <Plus size={15} /> Adicionar número
          </button>
        )}
        {phones.done && <p role="status" style={doneStyle}>{phones.done}</p>}
        {phones.error && <p role="alert" style={problemStyle}>{phones.error}</p>}
      </div>
      {/* Out of the page's cards, whose blur would trap a fixed dialog inside them. */}
      <Portal><ConfirmModal confirmModal={confirm} onCancel={() => setConfirm(null)} /></Portal>
    </div>
  );
}
