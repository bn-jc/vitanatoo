"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ExternalLink, LogIn, Pencil } from "lucide-react";
import { invitationNames } from "@/lib/couple-names";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitePreviewPath } from "@/lib/preview-link";
import { customerLabel, formatPhone, invitationsLine, nextEventDate, planLabel, type AdminCustomer, type AdminInvitation } from "@/lib/admin-customers";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";
import CopyWelcomeButton from "./CopyWelcomeButton";
import CustomerAddress from "./CustomerAddress";
import CustomerPhones from "./CustomerPhones";
import MoveInvitation from "./MoveInvitation";
import CustomerPlan from "./CustomerPlan";
import InvitationPlan from "./InvitationPlan";
import { doneStyle, muted, partHeading, problemStyle, rowButton } from "./admin-styles";

const titleOf = (inv: AdminInvitation) => inv.title?.trim() || invitationNames(inv, "bride-first") || "Sem título";

/**
 * One customer in /admin: a row that opens to the numbers that log in
 * and their invitations, each with its plan. "Abrir painel" opens that invitation's
 * dashboard as the customer, to help them (src/lib/admin-acting.ts). An open row
 * only shows the account: what changes it (numbers, address, a plan already
 * given, moving an invitation) appears after "Alterar conta" and goes again
 * with "Concluir" or closing the row. Giving a plan that was paid for is the
 * everyday job, so it's always there. Every change asks before it's made.
 */
export default function CustomerRow({ customer: c, siteHost, siteUrl, plans, showEvent, open, onToggle, received, onChanged, onInvitationMoved }: {
  customer: AdminCustomer;
  siteHost: string;
  siteUrl: string;
  /** Every plan, to pick from; null while they load. */
  plans: AdminPlan[] | null;
  /** Say when their next event is: the list goes by it. */
  showEvent: boolean;
  open: boolean;
  onToggle: () => void;
  /** The invitation just moved into this account: the row says so and takes the page there. */
  received: string | null;
  /** Something of theirs changed: load it again. */
  onChanged: () => Promise<void>;
  onInvitationMoved: (invitationId: string, toId: string) => Promise<void>;
}) {
  const [changing, setChanging] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rowRef = useRef<HTMLLIElement>(null);
  const receivedRef = useRef<HTMLParagraphElement>(null);
  const receivedInvitation = c.invitations.find((inv) => inv.id === received);
  const arrived = receivedInvitation?.id;

  useEffect(() => {
    if (!arrived) return;
    receivedRef.current?.focus({ preventScroll: true });
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    rowRef.current?.scrollIntoView?.({ block: "start", behavior: still ? "auto" : "smooth" });
  }, [arrived]);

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

  const plan = planLabel(c, plans);
  const nextEvent = showEvent ? nextEventDate(c, new Date().toLocaleDateString("en-CA")) : null;

  return (
    <li ref={rowRef} className="admin-row">
      <h3 style={{ margin: 0 }}>
        <button type="button" className="admin-row-toggle" aria-expanded={open} aria-controls={`customer-${c.id}`} onClick={() => { setChanging(false); onToggle(); }}>
          <span className="admin-row-who">
            <span style={{ fontWeight: 700, overflowWrap: "anywhere" }}>{c.name || "Sem nome"}</span>
            <span style={{ ...muted, fontVariantNumeric: "tabular-nums" }}>{formatPhone(c.phone)}</span>
          </span>
          <span className="admin-row-plan" style={muted}>{plan}</span>
          <span className="admin-row-invitations" style={muted}>{nextEvent ? new Date(`${nextEvent}T12:00:00`).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" }) : showEvent && c.invitations.length > 0 ? "Sem evento marcado" : invitationsLine(c.invitations)}</span>
          <ChevronDown className="admin-row-chevron" size={18} aria-hidden />
        </button>
      </h3>

      {open && (
        <div id={`customer-${c.id}`} className="admin-row-open">
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
            {receivedInvitation && (
              <p ref={receivedRef} tabIndex={-1} style={{ ...doneStyle, outline: "none" }}>
                {`"${titleOf(receivedInvitation)}" está agora nesta conta. `}
                {c.isAdmin ? "" : receivedInvitation.planId ? "Veja o convite e envie a mensagem de entrega." : "Dê-lhe um plano e envie a mensagem de entrega."}
              </p>
            )}
            <div style={{ ...muted, display: "flex", flexWrap: "wrap", columnGap: "1.25rem", rowGap: "0.15rem" }}>
              {c.email && <span style={{ overflowWrap: "anywhere" }}>{c.email}</span>}
              <span>Cliente desde {new Date(c.createdAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" })}</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center" }}>
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} disabled={opening !== null} onClick={() => openAs("/dashboard", "account")}>
                <LogIn size={15} /> {opening === "account" ? "A abrir…" : "Entrar como cliente"}
              </button>
              {!c.isAdmin && <CopyWelcomeButton customer={c} siteUrl={siteUrl} />}
              <button type="button" className="btn btn-ghost btn-sm" style={rowButton} aria-pressed={changing} onClick={() => setChanging(!changing)}>
                {changing ? <Check size={15} /> : <Pencil size={15} />} {changing ? "Concluir" : "Alterar conta"}
              </button>
            </div>
            <div aria-live="polite">
              {changing && <p className="admin-changing">Está a alterar a conta de {customerLabel(c)}. Cada mudança pede confirmação.</p>}
            </div>
            {error && <p role="alert" style={problemStyle}>{error}</p>}
          </div>

          {/* Keyed, so a form left open doesn't come back with the next "Alterar conta". */}
          <CustomerPlan customer={c} plans={plans} changing={changing} onChanged={onChanged} />
          <CustomerPhones key={`phones-${changing}`} customer={c} changing={changing} onChanged={onChanged} />
          <CustomerAddress key={`address-${changing}`} customer={c} changing={changing} siteHost={siteHost} onChanged={onChanged} />

          <div className="admin-part">
            <h4 style={partHeading}>Convites</h4>
            <div className="admin-invites" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "0.75rem" }}>
              {c.invitations.length === 0 ? (
                <p style={{ ...muted, margin: 0 }}>Ainda sem convites.{c.isAdmin ? "" : " Entre como cliente para criar o primeiro."}</p>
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
                        <InvitationPlan invitation={inv} titleOf={titleOf} owner={c} plans={plans} changing={changing} onChanged={onChanged} />
                        {changing && (
                          <MoveInvitation invitation={inv} title={titleOf(inv)} owner={c} plans={plans}
                            onMoved={(toId) => onInvitationMoved(inv.id, toId)} />
                        )}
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
