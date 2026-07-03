"use client";
import React from "react";
import Link from "next/link";
import { Heart, Calendar, Users, Zap, Clock, ChevronRight, ExternalLink, Trash2, FileText } from "lucide-react";
import { type Invitation, type Guest } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";

interface InvitationCardProps {
  inv: Invitation;
  guests: Guest[];
  onDelete: () => void;
  supportConfig: {
    support_email: string;
    support_msisdn: string;
  };
}

export default function InvitationCard({ inv, guests, onDelete }: InvitationCardProps) {
  const tmpl = getTemplate(inv.templateId || "onyx");
  const totalGuests = guests.reduce((a, g) => a + g.count, 0);
  const confirmed = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);

  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      const month = months[parseInt(parts[1], 10) - 1];
      return `${parts[2]} ${month}. ${parts[0]}`;
    }
    return dateStr;
  };

  return (
    <div
      style={{
        background: "hsl(var(--card))",
        border: "1px solid hsl(var(--border))",
        borderRadius: "1.75rem",
        overflow: "hidden",
        transition: "transform 0.3s cubic-bezier(0.4,0,0.2,1), box-shadow 0.3s",
        cursor: "default",
        display: "flex",
        flexDirection: "column",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = `0 20px 50px ${tmpl.colors.primary}25`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = "none";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      {/* Template preview header */}
      <div style={{ height: 100, background: `linear-gradient(135deg, ${tmpl.colors.bg}, ${tmpl.colors.card})`, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", background: tmpl.colors.primary, opacity: 0.12, top: -80, right: -60 }} />
        {/* Mini couple preview */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {inv.brideImage ? (
            <img src={inv.brideImage} alt="" style={{ width: 44, height: 54, borderRadius: "0.75rem", objectFit: "cover", transform: "rotate(-4deg)", border: `2px solid ${tmpl.colors.primary}50` }} />
          ) : (
            <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${tmpl.colors.primary}20`, transform: "rotate(-4deg)" }} />
          )}
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Heart fill="white" color="white" size={12} />
          </div>
          {inv.groomImage ? (
            <img src={inv.groomImage} alt="" style={{ width: 44, height: 54, borderRadius: "0.75rem", objectFit: "cover", transform: "rotate(4deg)", border: `2px solid ${tmpl.colors.secondary}50` }} />
          ) : (
            <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${tmpl.colors.secondary}20`, transform: "rotate(4deg)" }} />
          )}
        </div>
        {/* Status badges */}
        <div style={{ position: "absolute", top: "0.75rem", right: "0.75rem", display: "flex", gap: "0.4rem" }}>
          {!inv.isPaid && (
            inv.gracePeriodInfo?.isActive ? (
              <span className="badge" style={{ background: "hsl(190 90% 45%/0.12)", color: "hsl(190 90% 45%)", fontSize: "0.65rem", padding: "0.2rem 0.5rem", fontWeight: 700, border: "none" }}>
                <Clock size={9} /> Trial
              </span>
            ) : (
              <span className="badge" style={{ background: "hsl(40 90% 45%/0.12)", color: "hsl(40 90% 45%)", fontSize: "0.65rem", padding: "0.2rem 0.5rem", fontWeight: 700, border: "none" }}>
                <Clock size={9} /> Pendente
              </span>
            )
          )}
          <span className="badge" style={{ background: inv.status === "PUBLISHED" ? "hsl(145 60% 45%/0.12)" : "hsl(var(--fg2)/0.12)", color: inv.status === "PUBLISHED" ? "hsl(145 60% 45%)" : "hsl(var(--fg2))", fontSize: "0.65rem", padding: "0.2rem 0.5rem", fontWeight: 700, border: "none" }}>
            {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
          </span>
        </div>
        {/* Template name */}
        <div style={{ position: "absolute", bottom: "0.75rem", left: "0.75rem", display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.68rem", fontWeight: 700, color: tmpl.colors.primary, background: `${tmpl.colors.bg}cc`, padding: "0.2rem 0.55rem", borderRadius: "999px" }}>
          <div style={{ width: 5, height: 5, borderRadius: "50%", background: tmpl.colors.primary }} />
          {tmpl.name}
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding: "1.1rem 1.25rem", flex: 1, display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <div>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.3rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {inv.brideName} & {inv.groomName}
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "hsl(var(--fg2))", fontSize: "0.8rem", flexWrap: "wrap" }}>
            {inv.eventDate ? (
              <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
                <Calendar size={12} />{formatDate(inv.eventDate)}
              </span>
            ) : (
              <span>Data a definir</span>
            )}
            <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <Users size={12} />{totalGuests} convidados
            </span>
          </div>
        </div>

        {/* Guest confirmation progress bar */}
        {totalGuests > 0 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "hsl(var(--fg2))", marginBottom: "0.35rem" }}>
              <span>Confirmações</span>
              <span style={{ fontWeight: 700, color: "hsl(145 60% 50%)" }}>{confirmed}/{totalGuests}</span>
            </div>
            <div style={{ height: 3, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${totalGuests > 0 ? (confirmed / totalGuests) * 100 : 0}%`, background: `linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))`, borderRadius: 999, transition: "width 0.5s" }} />
            </div>
          </div>
        )}

        {/* Payment / Activate banners */}
        {!inv.isPaid && inv.payment?.status === "PENDING" && (
          <div style={{ background: "hsl(40 90% 45%/0.08)", border: "1px solid hsl(40 90% 45%/0.2)", borderRadius: "0.75rem", padding: "0.55rem 0.8rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Clock size={13} color="hsl(40 90% 45%)" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "hsl(40 90% 40%)" }}>
              Pagamento em verificação ({(inv.payment.amount / 100).toFixed(2)} MT)
            </span>
          </div>
        )}

        {!inv.isPaid && inv.payment?.status === "REJECTED" && (
          <div style={{ background: "hsl(0 80% 60%/0.08)", border: "1px solid hsl(0 80% 60%/0.2)", borderRadius: "0.75rem", padding: "0.55rem 0.8rem" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Zap size={13} color="hsl(0 80% 50%)" style={{ flexShrink: 0 }} />
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "hsl(0 80% 45%)" }}>Pagamento Rejeitado</span>
              </div>
              <Link href={`/dashboard/${inv.id}/upgrade`} style={{ fontSize: "0.7rem", fontWeight: 700, color: "hsl(0 80% 50%)", textDecoration: "underline" }}>
                Tentar Novamente
              </Link>
            </div>
            {inv.payment.adminNote && (
              <p style={{ fontSize: "0.7rem", color: "hsl(var(--fg2))", margin: "0.25rem 0 0 0", lineHeight: 1.3 }}>
                Motivo: {inv.payment.adminNote}
              </p>
            )}
          </div>
        )}

        {!inv.isPaid && !inv.gracePeriodInfo?.isActive && (!inv.payment || (inv.payment.status !== "PENDING" && inv.payment.status !== "REJECTED")) && (
          <Link
            href={`/dashboard/${inv.id}/upgrade`}
            style={{
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem",
              background: "hsl(40 90% 45%/0.08)", border: "1px solid hsl(40 90% 45%/0.2)",
              borderRadius: "0.75rem", padding: "0.55rem 0.8rem", textDecoration: "none",
              transition: "background 0.2s",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Zap size={13} color="hsl(40 90% 45%)" />
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "hsl(40 90% 40%)" }}>Activar Convite</span>
            </div>
            <ChevronRight size={13} color="hsl(40 90% 45%)" />
          </Link>
        )}

        {/* Actions — push to bottom */}
        <div style={{ marginTop: "auto", display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {/* Primary CTA */}
          <Link
            href={`/dashboard/${inv.id}`}
            className="btn btn-primary"
            style={{ flex: 1, color: "white", fontSize: "0.875rem", padding: "0.65rem 1rem" }}
          >
            Gerir <ChevronRight size={15} />
          </Link>
          {/* Icon actions */}
          <button
            type="button"
            className="icon-btn"
            onClick={() => window.open(`/invite/${inv.id}`, "_blank")}
            aria-label="Ver convite público"
            title="Ver convite"
            style={{ borderRadius: "0.875rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}
          >
            <ExternalLink size={16} />
          </button>
          {inv.isPaid && (
            <button
              type="button"
              className="icon-btn success"
              onClick={() => window.open(`/dashboard/receipt/${inv.id}`, "_blank")}
              aria-label="Ver recibo de pagamento"
              title="Recibo de pagamento"
              style={{ borderRadius: "0.875rem", background: "hsl(var(--card2))", border: "1px solid hsl(145 60% 50%/0.3)" }}
            >
              <FileText size={16} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn danger"
            onClick={onDelete}
            aria-label="Eliminar convite"
            title="Eliminar"
            style={{ borderRadius: "0.875rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
