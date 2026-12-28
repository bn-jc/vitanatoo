"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import { formatPlanPrice, planLimitsLine } from "@/lib/plans";
import { EMPTY_PLAN_DRAFT, draftFromPlan, useAdminPlans } from "@/hooks/admin/useAdminPlans";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import PlanEditor from "./PlanEditor";

const muted = { fontSize: "0.85rem", color: "hsl(var(--fg2))" } as const;
// width: auto beats .btn's full width on phones, so the actions stay on one row.
const iconButton = { width: "auto", minWidth: 44, minHeight: 44, justifyContent: "center", padding: "0.35rem 0.55rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" } as const;

/**
 * /admin/planos: the price plans the landing page shows, in its order, and
 * what each allows (src/lib/plan-limits.ts). An invitation gets one on its customer's row
 * in /admin, once they've paid.
 */
export default function PlansSection() {
  const admin = useAdminPlans();
  const { plans, error } = admin;
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmModalState | null>(null);

  const remove = (id: string, name: string) => setConfirm({
    show: true,
    title: "Apagar plano",
    description: `Apagar o plano "${name}"? Deixa de aparecer na página inicial.`,
    confirmText: "Apagar",
    onConfirm: async () => setActionError(await admin.remove(id)),
  });
  const move = async (id: string, direction: -1 | 1) => setActionError(await admin.move(id, direction));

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
        {editing !== "new" && (
          <button type="button" className="btn btn-ghost btn-sm" style={iconButton} onClick={() => setEditing("new")}>
            <Plus size={15} /> Novo plano
          </button>
        )}
      </header>

      {error && <AuthAlert message={error} />}
      {actionError && <AuthAlert message={actionError} />}
      {plans === null && !error && <p style={muted}>A carregar…</p>}

      {editing === "new" && (
        <div style={{ padding: "1rem", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))" }}>
          <PlanEditor idPrefix="plan-new" initial={EMPTY_PLAN_DRAFT} saveLabel="Criar plano"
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
        {plans?.map((p, i) => (
          <li key={p.id} style={{ padding: "0.85rem clamp(0.75rem, 3vw, 1rem)", borderRadius: "1.25rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", display: "grid", gap: "0.75rem" }}>
            {editing === p.id ? (
              <PlanEditor idPrefix={`plan-${p.id}`} initial={draftFromPlan(p)} saveLabel="Guardar"
                onCancel={() => setEditing(null)}
                onSave={async (draft) => {
                  const problem = await admin.save(draft, p.id);
                  if (!problem) setEditing(null);
                  return problem;
                }} />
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
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Subir ${p.name}`} disabled={i === 0} onClick={() => move(p.id, -1)}><ArrowUp size={14} /></button>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Descer ${p.name}`} disabled={i === plans.length - 1} onClick={() => move(p.id, 1)}><ArrowDown size={14} /></button>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} onClick={() => setEditing(p.id)}><Pencil size={14} /> Editar</button>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Apagar ${p.name}`} disabled={p.customers + p.invitations > 0}
                    title={p.customers + p.invitations > 0 ? "Está a ser usado: mude esses convites de plano primeiro" : undefined} onClick={() => remove(p.id, p.name)}><Trash2 size={14} /></button>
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
