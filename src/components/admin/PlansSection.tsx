"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpDown, EyeOff, Pencil, Plus } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import { formatPlanPrice, planLimitsLine } from "@/lib/plans";
import { EMPTY_PLAN_DRAFT, draftFromPlan, useAdminPlans } from "@/hooks/admin/useAdminPlans";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import PlanEditor from "./PlanEditor";
import { muted, primaryButton, rowButton } from "./admin-styles";

// width: auto beats .btn's full width on phones, so the actions stay on one row.
const iconButton = { width: "auto", minWidth: 44, minHeight: 44, justifyContent: "center", padding: "0.35rem 0.55rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" } as const;

/**
 * /admin/planos: the price plans the landing page shows, in its order, and
 * what each allows (src/lib/plan-limits.ts). An invitation gets one on its customer's row
 * in /admin, once they've paid. The list only shows them, one thing changes at a
 * time ("Editar", "Mudar ordem"), and nothing is live until it's saved. Deleting
 * one is inside its form.
 */
export default function PlansSection() {
  const admin = useAdminPlans();
  const { plans, error } = admin;
  const [editing, setEditing] = useState<string | "new" | null>(null);
  /** The order being arranged, as plan ids; null while it isn't. */
  const [order, setOrder] = useState<string[] | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmModalState | null>(null);

  const remove = (id: string, name: string) => setConfirm({
    show: true,
    title: "Apagar plano",
    description: `Apagar o plano "${name}"? Deixa de aparecer na página inicial.`,
    confirmText: "Apagar",
    onConfirm: async () => {
      const problem = await admin.remove(id);
      setActionError(problem);
      if (!problem) setEditing(null);
    },
  });

  const busy = editing !== null || order !== null;
  const listed = order && plans ? order.flatMap((id) => plans.find((p) => p.id === id) ?? []) : plans;
  const reordered = !!order && !!plans && order.some((id, i) => plans[i]?.id !== id);
  const move = (from: number, to: number) => setOrder((ids) => {
    if (!ids) return ids;
    const next = [...ids];
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  });
  const saveOrder = async () => {
    if (!order) return;
    setSavingOrder(true);
    setActionError(await admin.reorder(order));
    setOrder(null);
    setSavingOrder(false);
  };

  return (
    <>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <Link href="/admin" className="admin-text-button" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", paddingLeft: 0 }}><ArrowLeft size={15} aria-hidden /> Clientes</Link>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "1.9rem", fontWeight: 700, margin: 0 }}>Planos</h1>
          <p style={{ ...muted, margin: "0.25rem 0 0" }}>
            Os preços da página inicial. Sem um deles, o convite fica no plano Grátis: até 50 pessoas, enviado pelo cliente do seu próprio WhatsApp. A página inicial mostra também, a partir do preço, quanto custa ter mais metade das pessoas ou outro dia: metade do preço cada.
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {order ? (
            <>
              <button type="button" className="btn btn-primary btn-sm" style={{ ...rowButton, ...primaryButton }} disabled={savingOrder || !reordered} onClick={() => void saveOrder()}>{savingOrder ? "A guardar…" : "Guardar ordem"}</button>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={savingOrder} onClick={() => setOrder(null)}>Cancelar</button>
            </>
          ) : (
            <>
              {plans && plans.length > 1 && (
                <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={busy} onClick={() => { setActionError(null); setOrder(plans.map((p) => p.id)); }}>
                  <ArrowUpDown size={15} /> Mudar ordem
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={busy} onClick={() => setEditing("new")}>
                <Plus size={15} /> Novo plano
              </button>
            </>
          )}
        </div>
      </header>

      {error && <AuthAlert message={error} />}
      {actionError && <AuthAlert message={actionError} />}
      {plans === null && !error && <p style={muted}>A carregar…</p>}

      {editing === "new" && (
        <div style={{ padding: "1rem", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))" }}>
          <PlanEditor idPrefix="plan-new" initial={EMPTY_PLAN_DRAFT} isNew
            onCancel={() => setEditing(null)}
            onSave={async (draft) => {
              const problem = await admin.save(draft);
              if (!problem) setEditing(null);
              return problem;
            }} />
        </div>
      )}

      {plans?.length === 0 && editing !== "new" && <p style={muted}>Ainda não há planos.</p>}

      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.5rem" }}>
        {listed?.map((p, i) => (
          <li key={p.id} style={{ padding: "0.85rem clamp(0.75rem, 3vw, 1rem)", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", display: "grid", gap: "0.75rem" }}>
            {editing === p.id ? (
              <>
              <PlanEditor idPrefix={`plan-${p.id}`} initial={draftFromPlan(p)} usedBy={p.customers + p.invitations}
                onCancel={() => setEditing(null)}
                onSave={async (draft) => {
                  const problem = await admin.save(draft, p.id);
                  if (!problem) setEditing(null);
                  return problem;
                }} />
              <div style={{ borderTop: "1px solid hsl(var(--border))", paddingTop: "0.5rem" }}>
                {p.customers + p.invitations > 0
                  ? <p style={{ ...muted, margin: "0.25rem 0 0" }}>Não se pode apagar enquanto estiver a ser usado. Para o tirar da página inicial, esconda-o.</p>
                  : <button type="button" className="admin-text-button" style={{ paddingLeft: 0 }} onClick={() => remove(p.id, p.name)}>Apagar este plano</button>}
              </div>
              </>
            ) : (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span>{p.name}</span>
                    <span style={{ fontWeight: 600 }}>{formatPlanPrice(p)} MZN</span>
                    {p.highlighted && <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "0.1rem 0.45rem", borderRadius: 999, background: "hsl(var(--p-fill))", color: "white" }}>Destaque</span>}
                    {!p.isPublic && <span style={{ ...muted, fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "0.25rem" }}><EyeOff size={13} /> Escondido</span>}
                  </div>
                  <div style={muted}>{planLimitsLine(p)}</div>
                  <div style={{ ...muted, fontSize: "0.8rem" }}>
                    {p.invitations === 0 ? "Nenhum convite" : p.invitations === 1 ? "1 convite" : `${p.invitations} convites`}
                    {p.customers > 0 ? ` · ${p.customers} ${p.customers === 1 ? "conta" : "contas"}` : ""}
                    {p.audience ? ` · ${p.audience}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  {order ? (
                    <>
                      <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Subir ${p.name}`} disabled={i === 0 || savingOrder} onClick={() => move(i, i - 1)}><ArrowUp size={14} /></button>
                      <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Descer ${p.name}`} disabled={i === order.length - 1 || savingOrder} onClick={() => move(i, i + 1)}><ArrowDown size={14} /></button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Editar ${p.name}`} disabled={busy} onClick={() => { setActionError(null); setEditing(p.id); }}><Pencil size={14} /> Editar</button>
                  )}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Portal><ConfirmModal confirmModal={confirm} onCancel={() => setConfirm(null)} /></Portal>
    </>
  );
}
