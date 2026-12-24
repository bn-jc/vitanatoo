"use client";
import { useState } from "react";
import { ExternalLink, LogIn } from "lucide-react";
import { invitationNames } from "@/lib/couple-names";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitePreviewPath } from "@/lib/preview-link";
import { formatPlanPrice } from "@/lib/plans";
import { formatPhone } from "./format-phone";
import CustomerPhones from "./CustomerPhones";
import { setCustomerPlan, type AdminPlan } from "@/hooks/admin/useAdminPlans";

export interface AdminInvitation {
  id: string;
  title: string | null;
  type: string | null;
  status: string;
  eventDate: string | null;
  slug: string | null;
  ownerHandle: string | null;
  previewCode: string | null;
  brideName: string | null;
  groomName: string | null;
  honoreeName: string | null;
  guests: number;
}

export interface AdminCustomer {
  id: string;
  handle: string | null;
  name: string | null;
  phone: string;
  /** Other numbers that log in to this account (src/lib/login-phones.ts). */
  extraPhones: string[];
  email: string | null;
  createdAt: string;
  planId: string | null;
  planGrantedAt: string | null;
  invitations: AdminInvitation[];
}

const muted = { fontSize: "0.85rem", color: "hsl(var(--fg2))" } as const;

/**
 * One customer in /admin, with their invitations. "Abrir painel" opens that
 * invitation's dashboard as the customer, to help them (src/lib/admin-acting.ts).
 */
export default function CustomerCard({ customer: c, siteHost, plans, onPlanChanged, onPhonesChanged }: {
  customer: AdminCustomer;
  siteHost: string;
  /** Every plan, to pick from; null while they load. */
  plans: AdminPlan[] | null;
  onPlanChanged: () => void;
  onPhonesChanged: () => void;
}) {
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  const changePlan = async (planId: string) => {
    setSavingPlan(true);
    setError(null);
    const problem = await setCustomerPlan(c.id, planId || null);
    setSavingPlan(false);
    if (problem) setError(problem);
    else onPlanChanged();
  };

  const openAs = async (target: string, key: string) => {
    setOpening(key);
    setError(null);
    const res = await fetch(`/api/admin/customers/${c.id}/act-as`, { method: "POST" }).catch(() => null);
    if (res?.ok) {
      window.location.assign(target);
      return;
    }
    const data = await res?.json().catch(() => ({}));
    setError(data?.error ?? "Não foi possível entrar na conta do cliente.");
    setOpening(null);
  };

  return (
    <article className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "1rem 1.25rem", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700 }}>{c.name || "Sem nome"}</div>
          <div style={{ ...muted, wordBreak: "break-all" }}>
            {c.handle ? `${siteHost}/${c.handle}` : "Sem endereço"} · {formatPhone(c.phone)}{c.email ? ` · ${c.email}` : ""}
          </div>
          <div style={{ ...muted, fontSize: "0.8rem" }}>
            desde {new Date(c.createdAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" })}
          </div>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" disabled={opening !== null} onClick={() => openAs("/dashboard", "account")}
          style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
          <LogIn size={15} /> {opening === "account" ? "A abrir…" : "Entrar como cliente"}
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
        <label htmlFor={`plan-${c.id}`} style={{ ...muted, fontWeight: 600 }}>Plano</label>
        <select id={`plan-${c.id}`} className="input" style={{ flex: "1 1 12rem", width: "100%", minWidth: 0, maxWidth: "24rem", padding: "0.4rem 0.75rem", fontSize: "0.9rem" }}
          value={c.planId ?? ""} disabled={plans === null || savingPlan} onChange={(e) => changePlan(e.target.value)}>
          <option value="">Sem plano</option>
          {plans?.map((p) => <option key={p.id} value={p.id}>{p.name} · {formatPlanPrice(p)} MZN</option>)}
        </select>
        {savingPlan && <span style={muted}>A guardar…</span>}
        {!savingPlan && c.planId && c.planGrantedAt && (
          <span style={{ ...muted, fontSize: "0.8rem" }}>desde {new Date(c.planGrantedAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" })}</span>
        )}
      </div>

      <CustomerPhones customer={c} onChanged={onPhonesChanged} />

      {c.invitations.length === 0 ? (
        <p style={{ ...muted, margin: 0 }}>Ainda sem convites.</p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.5rem" }}>
          {c.invitations.map((inv) => (
            <li key={inv.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", padding: "0.65rem 0.85rem", borderRadius: "0.85rem", background: "hsl(var(--border) / 0.25)" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span>{inv.title?.trim() || invitationNames(inv, "bride-first") || "Sem título"}</span>
                  <span style={{ fontSize: "0.7rem", fontWeight: 700, padding: "0.1rem 0.45rem", borderRadius: "999px", background: inv.status === "PUBLISHED" ? "hsl(var(--ok) / 0.15)" : "hsl(var(--border) / 0.6)", color: inv.status === "PUBLISHED" ? "hsl(var(--ok))" : "hsl(var(--fg2))" }}>
                    {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
                  </span>
                </div>
                <div style={{ ...muted, fontSize: "0.8rem" }}>
                  {inv.type === "birthday" ? "Aniversário" : "Casamento"}
                  {inv.eventDate ? ` · ${formatDateBeautifully(inv.eventDate)}` : ""}
                  {` · ${inv.guests} ${inv.guests === 1 ? "convidado" : "convidados"}`}
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {inv.previewCode && (
                  <a href={invitePreviewPath(inv)} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    <ExternalLink size={14} /> Ver convite
                  </a>
                )}
                <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} disabled={opening !== null} onClick={() => openAs(`/dashboard/${inv.id}`, inv.id)}>
                  {opening === inv.id ? "A abrir…" : "Abrir painel"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" style={{ color: "hsl(var(--error))", fontSize: "0.85rem", margin: 0 }}>{error}</p>}
    </article>
  );
}
