"use client";
import { useState } from "react";
import { ChevronDown, ExternalLink, LogIn } from "lucide-react";
import { invitationNames } from "@/lib/couple-names";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitePreviewPath } from "@/lib/preview-link";
import { formatPhone, invitationsLine, type AdminCustomer, type AdminInvitation } from "@/lib/admin-customers";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";
import CopyWelcomeButton from "./CopyWelcomeButton";
import CustomerPhones from "./CustomerPhones";
import MoveInvitation from "./MoveInvitation";
import CustomerPlan from "./CustomerPlan";
import { doneStyle, muted, partHeading, problemStyle, rowButton } from "./admin-styles";

const titleOf = (inv: AdminInvitation) => inv.title?.trim() || invitationNames(inv, "bride-first") || "Sem título";

/**
 * One customer in /admin: a row that opens to their plan, the numbers that
 * log in and their invitations. "Abrir painel" opens that invitation's
 * dashboard as the customer, to help them (src/lib/admin-acting.ts).
 */
export default function CustomerRow({ customer: c, customers, siteHost, siteUrl, plans, onPlanChanged, onPhonesChanged, onInvitationMoved }: {
  customer: AdminCustomer;
  /** Every customer, to move an invitation to. */
  customers: AdminCustomer[];
  siteHost: string;
  siteUrl: string;
  /** Every plan, to pick from; null while they load. */
  plans: AdminPlan[] | null;
  onPlanChanged: () => Promise<void>;
  onPhonesChanged: () => Promise<void>;
  onInvitationMoved: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moved, setMoved] = useState<string | null>(null);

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

  const plan = c.planId ? plans?.find((p) => p.id === c.planId)?.name ?? "Com plano" : c.isAdmin ? "Administração" : "Sem plano";

  return (
    <li className="admin-row">
      <h3 style={{ margin: 0 }}>
        <button type="button" className="admin-row-toggle" aria-expanded={open} aria-controls={`customer-${c.id}`} onClick={() => setOpen(!open)}>
          <span className="admin-row-who">
            <span style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{c.name || "Sem nome"}</span>
            <span style={{ ...muted, fontVariantNumeric: "tabular-nums" }}>{formatPhone(c.phone)}</span>
          </span>
          <span className="admin-row-plan" style={{ ...muted, ...(plan === "Sem plano" ? { color: "hsl(var(--warn))", fontWeight: 600 } : {}) }}>{plan}</span>
          <span className="admin-row-invitations" style={muted}>{invitationsLine(c.invitations)}</span>
          <ChevronDown className="admin-row-chevron" size={18} aria-hidden />
        </button>
      </h3>

      {open && (
        <div id={`customer-${c.id}`} className="admin-row-open">
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
            <div style={{ ...muted, display: "flex", flexWrap: "wrap", columnGap: "1.25rem", rowGap: "0.15rem" }}>
              <span style={{ overflowWrap: "anywhere" }}>{c.handle ? `${siteHost}/${c.handle}` : "Sem endereço"}</span>
              {c.email && <span style={{ overflowWrap: "anywhere" }}>{c.email}</span>}
              <span>Cliente desde {new Date(c.createdAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={opening !== null} onClick={() => openAs("/dashboard", "account")}>
                <LogIn size={15} /> {opening === "account" ? "A abrir…" : "Entrar como cliente"}
              </button>
              {!c.isAdmin && <CopyWelcomeButton customer={c} siteUrl={siteUrl} />}
            </div>
            {error && <p role="alert" style={problemStyle}>{error}</p>}
          </div>

          <CustomerPlan customer={c} plans={plans} onChanged={onPlanChanged} />
          <CustomerPhones customer={c} onChanged={onPhonesChanged} />

          <div className="admin-part">
            <h4 style={partHeading}>Convites</h4>
            <div className="admin-invites" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
              {moved && <p role="status" style={doneStyle}>{moved}</p>}
              {c.invitations.length === 0 ? (
                <p style={{ ...muted, margin: 0 }}>Ainda sem convites. Entre como cliente para criar o primeiro.</p>
              ) : (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
                  {c.invitations.map((inv) => (
                    <li key={inv.id} className="admin-invitation">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, display: "flex", alignItems: "baseline", columnGap: "0.6rem", flexWrap: "wrap" }}>
                          <span style={{ overflowWrap: "anywhere" }}>{titleOf(inv)}</span>
                          <span style={{ fontSize: "0.8rem", color: inv.status === "PUBLISHED" ? "hsl(var(--ok))" : "hsl(var(--fg2))" }}>
                            {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
                          </span>
                        </div>
                        <div style={muted}>
                          {inv.type === "birthday" ? "Aniversário" : "Casamento"}
                          {inv.eventDate ? ` · ${formatDateBeautifully(inv.eventDate)}` : ""}
                          {` · ${inv.guests} ${inv.guests === 1 ? "convidado" : "convidados"}`}
                        </div>
                      </div>
                      <div className="admin-invitation-actions">
                        <button type="button" className="btn btn-ghost btn-sm" style={{ minHeight: 44 }} disabled={opening !== null} onClick={() => openAs(`/dashboard/${inv.id}`, inv.id)}>
                          {opening === inv.id ? "A abrir…" : "Abrir painel"}
                        </button>
                        {inv.previewCode && (
                          <a href={invitePreviewPath(inv)} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{ minHeight: 44 }}>
                            <ExternalLink size={14} /> Ver convite
                          </a>
                        )}
                      </div>
                      <div className="admin-invitation-move">
                        <MoveInvitation invitationId={inv.id} title={titleOf(inv)} owner={c} customers={customers}
                          onMoved={async (to) => { setMoved(`"${titleOf(inv)}" está agora na conta de ${to}.`); await onInvitationMoved(); }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
