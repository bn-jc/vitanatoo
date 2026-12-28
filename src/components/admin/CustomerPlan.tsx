"use client";
import { useState } from "react";
import { Tag } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import type { AdminCustomer } from "@/lib/admin-customers";
import { removeAccountPlan, type AdminPlan } from "@/hooks/admin/useAdminPlans";
import { muted, partHeading, problemStyle } from "./admin-styles";

/**
 * The plan an account has from before each event had its own: it still covers
 * the customer's new invitations, up to its limits, until it's taken away.
 */
export default function CustomerPlan({ customer: c, plans, changing, onChanged }: {
  customer: AdminCustomer;
  plans: AdminPlan[] | null;
  /** "Alterar conta" is on: it can be taken away. */
  changing: boolean;
  onChanged: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const plan = plans?.find((p) => p.id === c.planId);
  if (!c.planId) return null;

  const used = c.invitations.filter((i) => i.planId).length;
  const left = plan && plan.invitationLimit !== null ? Math.max(0, plan.invitationLimit - used) : null;
  const covers = !plan ? "" : left === null ? "Todos os convites novos ficam com ele." : left === 0 ? "Já não cobre convites novos." : `Ainda cobre ${left} ${left === 1 ? "convite novo" : "convites novos"}.`;

  const remove = async () => {
    setSaving(true);
    setError(null);
    const problem = await removeAccountPlan(c.id);
    if (problem) setError(problem);
    else await onChanged();
    setSaving(false);
  };

  return (
    <div className="admin-part">
      <h4 style={partHeading}>Plano da conta</h4>
      <div className="admin-invites" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", justifyItems: "start" }}>
        <p style={{ ...muted, margin: 0 }}><span style={{ color: "hsl(var(--fg))", fontWeight: 600 }}>{plan?.name ?? "Com plano"}</span>{covers && `. ${covers}`}</p>
        {changing && <button type="button" className="admin-text-button" style={{ paddingLeft: 0 }} disabled={saving} onClick={() => setAsking(true)}>{saving ? "A retirar…" : "Retirar da conta"}</button>}
        {error && <p role="alert" style={problemStyle}>{error}</p>}
      </div>
      <Portal>
        <ConfirmModal onCancel={() => setAsking(false)} confirmModal={{
          show: asking,
          icon: Tag,
          title: "Retirar o plano da conta?",
          description: `Os convites novos de ${c.name || "este cliente"} passam a começar no plano Grátis. Os que já existem ficam com o que têm.`,
          confirmText: "Retirar plano",
          onConfirm: () => void remove(),
        }} />
      </Portal>
    </div>
  );
}
