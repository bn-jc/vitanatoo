"use client";
import AuthAlert from "@/components/auth/AuthAlert";
import { usePaymentAccounts } from "@/hooks/admin/usePaymentAccounts";
import { WALLETS } from "@/lib/payment-accounts";
import { doneStyle, muted, primaryButton, rowButton } from "./admin-styles";

/** /admin/planos: the M-Pesa and e-Mola numbers a customer without a plan sees on their dashboard. */
export default function PaymentAccountsCard() {
  const { draft, error, saving, saved, change, save } = usePaymentAccounts();
  return (
    <section aria-labelledby="payment-accounts" style={{ padding: "1rem", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", display: "grid", gap: "0.85rem" }}>
      <div>
        <h2 id="payment-accounts" style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700 }}>Dados de pagamento</h2>
        <p style={{ ...muted, margin: "0.25rem 0 0" }}>Para onde os clientes sem plano enviam o dinheiro. Aparecem no painel deles assim que guardar. Deixe em branco o que não aceita.</p>
      </div>
      {error && <AuthAlert message={error} />}
      {draft === null ? !error && <p style={{ ...muted, margin: 0 }}>A carregar…</p> : (
        <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }} style={{ display: "grid", gap: "1rem" }}>
          {WALLETS.map(({ key, label, prefixes }) => (
            <div key={key} style={{ display: "grid", gap: "0.75rem 1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))" }}>
              <div className="field">
                <label className="label" htmlFor={`pay-${key}-number`}>Número {label}</label>
                <input id={`pay-${key}-number`} className="input" inputMode="tel" autoComplete="off" placeholder={`${prefixes[0]} 000 0000`}
                  value={draft[key].number} onChange={(e) => change(key, "number", e.target.value)} />
              </div>
              <div className="field">
                <label className="label" htmlFor={`pay-${key}-name`}>Nome da conta {label}</label>
                <input id={`pay-${key}-name`} className="input" autoComplete="off" placeholder="Como aparece a quem envia"
                  value={draft[key].name} onChange={(e) => change(key, "name", e.target.value)} />
              </div>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={saving}>{saving ? "A guardar…" : "Guardar dados"}</button>
            <span role="status" style={doneStyle}>{saved ? "Guardado." : ""}</span>
          </div>
        </form>
      )}
    </section>
  );
}
