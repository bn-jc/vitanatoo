"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, EyeOff, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import AuthAlert from "@/components/auth/AuthAlert";
import { formatPlanPrice, planLimitsLine } from "@/lib/plans";
import { EMPTY_PLAN_DRAFT, draftFromPlan, type useAdminPlans } from "@/hooks/admin/useAdminPlans";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import Portal from "@/components/ui/Portal";
import PlanEditor from "./PlanEditor";

const muted = { fontSize: "0.85rem", color: "hsl(var(--fg2))" } as const;
// width: auto beats .btn's full width on phones, so the actions stay on one row.
const iconButton = { width: "auto", minHeight: 44, padding: "0.35rem 0.55rem", display: "inline-flex", alignItems: "center", gap: "0.3rem" } as const;

/**
 * /admin's "Planos": the price plans the landing page shows, in its order,
 * and what each allows (src/lib/plan-limits.ts). A customer gets one on
 * their row above, once they've paid.
 */
export default function PlansSection({ admin }: { admin: ReturnType<typeof useAdminPlans> }) {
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
    <section className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "1.5rem", display: "grid", gap: "1rem" }} aria-labelledby="admin-plans">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
        <div>
          <h2 id="admin-plans" style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Tag size={18} /> Planos
          </h2>
          <p style={{ ...muted, margin: "0.25rem 0 0" }}>
            Os preços da página inicial. Sem plano, o cliente monta o convite mas não o publica nem envia mensagens.
          </p>
        </div>
        {editing !== "new" && (
          <button type="button" className="btn btn-ghost btn-sm" style={iconButton} onClick={() => setEditing("new")}>
            <Plus size={15} /> Novo plano
          </button>
        )}
      </div>

      {error && <AuthAlert message={error} />}
      {actionError && <AuthAlert message={actionError} />}
      {plans === null && !error && <p style={muted}>A carregar…</p>}

      {editing === "new" && (
        <div style={{ padding: "1rem", borderRadius: "0.85rem", background: "hsl(var(--border) / 0.25)" }}>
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
          <li key={p.id} style={{ padding: "0.85rem 1rem", borderRadius: "0.85rem", background: "hsl(var(--border) / 0.25)", display: "grid", gap: "0.75rem" }}>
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
                    {p.customers === 0 ? "Nenhum cliente" : p.customers === 1 ? "1 cliente" : `${p.customers} clientes`}
                    {p.audience ? ` · ${p.audience}` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Subir ${p.name}`} disabled={i === 0} onClick={() => move(p.id, -1)}><ArrowUp size={14} /></button>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Descer ${p.name}`} disabled={i === plans.length - 1} onClick={() => move(p.id, 1)}><ArrowDown size={14} /></button>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} onClick={() => setEditing(p.id)}><Pencil size={14} /> Editar</button>
                  <button type="button" className="btn btn-ghost btn-sm" style={iconButton} aria-label={`Apagar ${p.name}`} disabled={p.customers > 0}
                    title={p.customers > 0 ? "Tem clientes: mude-os de plano primeiro" : undefined} onClick={() => remove(p.id, p.name)}><Trash2 size={14} /></button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {/* Out of this card, whose blur would trap a fixed dialog inside it. */}
      <Portal><ConfirmModal confirmModal={confirm} onCancel={() => setConfirm(null)} /></Portal>
    </section>
  );
}
