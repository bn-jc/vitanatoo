"use client";
import { useState } from "react";
import { Pencil, Wallet } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import ConfirmModal, { type ConfirmChange } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { usePaymentAccounts } from "@/hooks/admin/usePaymentAccounts";
import { formatPhone } from "@/lib/admin-customers";
import { WALLETS, parsePaymentAccounts, type PaymentAccount } from "@/lib/payment-accounts";
import { doneStyle, muted, primaryButton, rowButton } from "./admin-styles";

const accountText = (a: PaymentAccount | null) => a ? `${formatPhone(a.number)}, em nome de ${a.name}` : "Não aceitamos";

/**
 * /admin/planos: the M-Pesa and e-Mola numbers a customer without a plan sees on
 * their dashboard. A wrong one sends their money to a stranger, so they only
 * show until "Alterar", and a change is confirmed against what's there now.
 */
export default function PaymentAccountsCard() {
  const { stored, draft, error, setError, saving, saved, edit, cancel, change, save } = usePaymentAccounts();
  const [changes, setChanges] = useState<ConfirmChange[] | null>(null);

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stored || saving) return;
    const typed = parsePaymentAccounts(draft);
    if (typed.error !== undefined) return setError(typed.error);
    setError(null);
    const found = WALLETS.map(({ key, label }) => ({ label, from: accountText(stored[key]), to: accountText(typed.accounts[key]) })).filter((c) => c.from !== c.to);
    if (found.length === 0) cancel();
    else setChanges(found);
  };

  return (
    <section aria-labelledby="payment-accounts" style={{ padding: "1rem", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", display: "grid", gap: "0.85rem" }}>
      <div>
        <h2 id="payment-accounts" style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Dados de pagamento</h2>
        <p style={{ ...muted, margin: "0.25rem 0 0" }}>Para onde os clientes sem plano enviam o dinheiro. Aparecem no painel deles.{draft ? " Deixe em branco o que não aceita." : ""}</p>
      </div>
      {error && <AuthAlert message={error} />}
      {!stored && !error && <p style={{ ...muted, margin: 0 }}>A carregar…</p>}
      {stored && !draft && (
        <>
          <dl style={{ margin: 0, display: "grid", gap: "0.5rem" }}>
            {WALLETS.map(({ key, label }) => (
              <div key={key} style={{ display: "flex", flexWrap: "wrap", columnGap: "0.75rem", alignItems: "baseline" }}>
                <dt style={{ ...muted, minWidth: "4.5rem" }}>{label}</dt>
                <dd style={{ margin: 0, fontWeight: 600, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{accountText(stored[key])}</dd>
              </div>
            ))}
          </dl>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={edit}><Pencil size={15} /> Alterar dados</button>
            <span role="status" style={doneStyle}>{saved ? "Guardado." : ""}</span>
          </div>
        </>
      )}
      {draft && (
        <form noValidate onSubmit={ask} style={{ display: "grid", gap: "1rem" }}>
          {WALLETS.map(({ key, label, prefixes }) => (
            <div key={key} style={{ display: "grid", gap: "0.75rem 1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))" }}>
              <div className="field">
                <label className="label" htmlFor={`pay-${key}-number`}>Número {label}</label>
                <input id={`pay-${key}-number`} className="input" inputMode="tel" autoComplete="off" placeholder={`${prefixes[0]} 000 0000`} disabled={saving}
                  value={draft[key].number} onChange={(e) => change(key, "number", e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor={`pay-${key}-name`}>Nome da conta {label}</label>
                <input id={`pay-${key}-name`} className="input" autoComplete="off" placeholder="Como aparece a quem envia" disabled={saving}
                  value={draft[key].name} onChange={(e) => change(key, "name", e.target.value)} />
              </div>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={saving}>{saving ? "A guardar…" : "Guardar dados"}</button>
            <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={saving} onClick={cancel}>Cancelar</button>
          </div>
        </form>
      )}
      <Portal>
        <ConfirmModal onCancel={() => setChanges(null)} confirmModal={changes && {
          show: true,
          tone: "primary",
          careful: true,
          icon: Wallet,
          title: "Mudar os dados de pagamento?",
          description: "Os clientes passam logo a enviar o dinheiro para aqui. Confira cada algarismo.",
          changes,
          confirmText: "Mudar dados",
          onConfirm: () => void save(),
        }} />
      </Portal>
    </section>
  );
}
