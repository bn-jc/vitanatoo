"use client";
import { useRef, useState } from "react";
import { Tag } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { paymentMethodName, type PlanPaymentInfo } from "@/lib/plan-payment-info";
import { formatMeticais, formatPlanPrice } from "@/lib/plans";
import type { AdminCustomer } from "@/lib/admin-customers";
import { setCustomerPlan, type AdminPlan } from "@/hooks/admin/useAdminPlans";
import { doneStyle, muted, partHeading, primaryButton, problemStyle, rowButton, warnStyle } from "./admin-styles";

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" });

/** What an online payment needs us to look at, or null when it simply gave the plan. */
function paymentProblem(p: PlanPaymentInfo): string | null {
  if (p.status === "REFUNDED") return "Devolvido.";
  if (p.status === "CHARGEBACK") return "Contestado e devolvido.";
  if (p.status === "REVIEW") return "Pago com outro valor ou moeda: veja no Zenofy e escolha o plano à mão.";
  return p.grantedAt ? null : "Pago, mas não mudou o plano que já tinha: escolha-o à mão ou devolva o valor no Zenofy.";
}

/**
 * The plan a customer paid for. Picking one changes nothing until it's saved,
 * and taking a plan away asks first: it stops their publishing and messages.
 */
export default function CustomerPlan({ customer: c, plans, onChanged }: {
  customer: AdminCustomer;
  /** Every plan, to pick from; null while they load. */
  plans: AdminPlan[] | null;
  onChanged: () => Promise<void>;
}) {
  const current = c.planId ?? "";
  // The plan picked but not saved yet; null while the select shows the customer's own.
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const selectRef = useRef<HTMLSelectElement>(null);
  const value = picked ?? current;
  const changed = value !== current;

  const pick = (planId: string | null) => { setPicked(planId); setError(null); setSaved(false); };

  const save = async () => {
    setSaving(true);
    setError(null);
    const problem = await setCustomerPlan(c.id, value || null);
    if (problem) setError(problem);
    else {
      await onChanged();
      setPicked(null);
      setSaved(true);
    }
    setSaving(false);
  };

  return (
    <div className="admin-part">
      <h4 style={partHeading}><label htmlFor={`plan-${c.id}`}>Plano</label></h4>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem", justifyItems: "start" }}>
        <select ref={selectRef} id={`plan-${c.id}`} className="input" style={{ width: "100%", maxWidth: "26rem", minHeight: 44, padding: "0.4rem 1rem", fontSize: "0.9rem", textOverflow: "ellipsis" }}
          value={value} disabled={plans === null || saving} onChange={(e) => pick(e.target.value)}>
          <option value="">Sem plano</option>
          {plans?.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatPlanPrice(p)} MZN</option>)}
        </select>
        {changed ? (
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={saving} onClick={() => (value ? void save() : setAsking(true))}>
              {saving ? "A guardar…" : value ? "Guardar plano" : "Retirar plano"}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={saving} onClick={() => { pick(null); selectRef.current?.focus(); }}>Cancelar</button>
          </div>
        ) : saved ? (
          <p role="status" style={doneStyle}>{current ? "Plano guardado." : "Plano retirado."}</p>
        ) : c.planId && c.planGrantedAt ? (
          <p style={{ ...muted, margin: 0 }}>Desde {shortDate(c.planGrantedAt)}</p>
        ) : null}
        {error && <p role="alert" style={problemStyle}>{error}</p>}
        {c.payments.length > 0 && (
          <ul aria-label="Pagamentos online" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.35rem" }}>
            {c.payments.map((p) => {
              const problem = paymentProblem(p);
              return (
                <li key={p.id} style={muted}>
                  {["Zenofy", p.paidAt && shortDate(p.paidAt), `${p.planName}, ${formatMeticais(p.amount)} MZN`, paymentMethodName(p.method)].filter(Boolean).join(" · ")}
                  {problem && <span style={{ ...warnStyle, display: "block" }}>{problem}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Portal>
        <ConfirmModal onCancel={() => setAsking(false)} confirmModal={{
          show: asking,
          icon: Tag,
          title: "Retirar o plano?",
          description: `${c.name || "Este cliente"} deixa de poder publicar convites e enviar mensagens por WhatsApp. O que já está publicado continua no ar.`,
          confirmText: "Retirar plano",
          onConfirm: () => void save(),
        }} />
      </Portal>
    </div>
  );
}
