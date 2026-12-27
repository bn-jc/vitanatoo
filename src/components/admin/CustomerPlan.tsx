"use client";
import { useRef, useState } from "react";
import { Tag } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import { formatPlanPrice } from "@/lib/plans";
import type { AdminCustomer } from "@/lib/admin-customers";
import { setCustomerPlan, type AdminPlan } from "@/hooks/admin/useAdminPlans";
import { doneStyle, muted, partHeading, primaryButton, problemStyle, rowButton } from "./admin-styles";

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
          <p style={{ ...muted, margin: 0 }}>Desde {new Date(c.planGrantedAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" })}</p>
        ) : null}
        {error && <p role="alert" style={problemStyle}>{error}</p>}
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
