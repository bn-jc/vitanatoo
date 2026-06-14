"use client";
import React from "react";
import Link from "next/link";
import { Heart, Calendar, Users, Zap, Clock, ChevronRight, ExternalLink, Trash2 } from "lucide-react";
import { type Invitation, type Guest, calculateInvitationScore, getInvitationLevel } from "@/lib/invitations";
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

export default function InvitationCard({ inv, guests, onDelete, supportConfig }: InvitationCardProps) {
  const tmpl = getTemplate(inv.templateId || "onyx");
  const totalGuests = guests.reduce((a, g) => a + g.count, 0);
  const confirmed = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);

  // Outer score & level calculation
  const score = calculateInvitationScore(inv, guests.length);
  const level = getInvitationLevel(score);
  const levelTitle = level.shortTitle;
  const levelColor = level.color;
  const levelBg = level.bgColor;

  return (
    <div 
      style={{ 
        background: "hsl(var(--card))", 
        border: "1px solid hsl(var(--border))", 
        borderRadius: "1.75rem", 
        overflow: "hidden", 
        transition: "transform 0.3s, box-shadow 0.3s", 
        cursor: "default" 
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
        {/* Mini preview elements */}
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
        {/* Status badge */}
        <div style={{ position: "absolute", top: "0.75rem", right: "0.75rem", display: "flex", gap: "0.4rem" }}>
          {!inv.isPaid && (
            <span className="badge badge-pending" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", background: "hsl(45 90% 55%/0.15)", color: "hsl(45 90% 40%)", border: "1px solid hsl(45 90% 55%/0.4)", fontWeight: 700 }}>
              <Clock size={10} /> Pendente
            </span>
          )}
          <span className={`badge ${inv.status === "PUBLISHED" ? "badge-confirmed" : "badge-pending"}`}>
            {inv.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
          </span>
        </div>
        {/* Template name */}
        <div style={{ position: "absolute", bottom: "0.75rem", left: "0.75rem", display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.7rem", fontWeight: 700, color: tmpl.colors.primary, background: `${tmpl.colors.bg}cc`, padding: "0.2rem 0.6rem", borderRadius: "999px" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: tmpl.colors.primary }} />
          {tmpl.name}
        </div>
      </div>

      {/* Card body */}
      <div className="invitation-card-body" style={{ padding: "1.25rem 1.5rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.15rem", fontWeight: 700, marginBottom: "0.35rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {inv.brideName} &amp; {inv.groomName}
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "hsl(var(--fg2))", fontSize: "0.82rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
          {inv.eventDate ? (
            <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <Calendar size={13} />{(() => {
                const parts = inv.eventDate.split('T')[0].split('-');
                if (parts.length === 3) {
                  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
                  const month = months[parseInt(parts[1], 10) - 1];
                  return `${parts[2]} de ${month}. de ${parts[0]}`;
                }
                return inv.eventDate;
              })()}
            </span>
          ) : (
            <span style={{ color: "hsl(var(--fg2))" }}>Data a definir</span>
          )}
          <span style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}>
            <Users size={13} />{totalGuests} convidados
          </span>
        </div>

        {/* Centro de Excelência rating indicator */}
        <div style={{ marginBottom: "1.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "hsl(var(--fg2))", marginBottom: "0.4rem" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
              ⭐ Excelência do Convite
            </span>
            <span style={{ 
              fontWeight: 700, 
              color: levelColor, 
              background: levelBg, 
              padding: "0.1rem 0.5rem", 
              borderRadius: "0.35rem", 
              fontSize: "0.68rem" 
            }}>
              {levelTitle} ({score}%)
            </span>
          </div>
          <div style={{ height: 4, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${score}%`, background: `linear-gradient(90deg, hsl(var(--p)), ${levelColor})`, borderRadius: 999, transition: "width 0.5s" }} />
          </div>
        </div>

        {/* Guest progress bar */}
        {totalGuests > 0 && (
          <div style={{ marginBottom: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.72rem", color: "hsl(var(--fg2))", marginBottom: "0.4rem" }}>
              <span>Confirmações</span>
              <span style={{ fontWeight: 700, color: "hsl(145 60% 50%)" }}>{confirmed}/{totalGuests}</span>
            </div>
            <div style={{ height: 4, background: "hsl(var(--border))", borderRadius: 999, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${totalGuests > 0 ? (confirmed / totalGuests) * 100 : 0}%`, background: `linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))`, borderRadius: 999, transition: "width 0.5s" }} />
            </div>
          </div>
        )}

        {/* Payment and Activate banners */}
        {!inv.isPaid && inv.payment?.status === "PENDING" && (
          <div style={{ background: "hsl(45 90% 55%/0.1)", border: "1px solid hsl(45 90% 55%/0.3)", borderRadius: "1rem", padding: "0.75rem 1rem", marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <Clock size={15} color="hsl(45 90% 40%)" />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(45 90% 35%)" }}>Pagamento Pendente</span>
            </div>
            <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
              O seu pagamento de {(inv.payment.amount / 100).toFixed(2)} MT está em verificação.
              Em caso de dúvidas, contacte: <strong>{supportConfig.support_msisdn}</strong> ou <strong>{supportConfig.support_email}</strong>.
            </p>
          </div>
        )}

        {!inv.isPaid && inv.payment?.status === "REJECTED" && (
          <div style={{ background: "hsl(0 80% 60%/0.1)", border: "1px solid hsl(0 80% 60%/0.3)", borderRadius: "1rem", padding: "0.75rem 1rem", marginBottom: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
              <Zap size={15} color="hsl(0 80% 40%)" />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(0 80% 40%)" }}>Pagamento Rejeitado</span>
            </div>
            <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", lineHeight: 1.4, marginBottom: "0.5rem" }}>
              Não foi possível verificar o pagamento de {(inv.payment.amount / 100).toFixed(2)} MT.
              {inv.payment.adminNote && <span> Motivo: {inv.payment.adminNote}</span>}
            </p>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <Link href={`/dashboard/${inv.id}/upgrade`} className="btn" style={{ fontSize: "0.7rem", padding: "0.3rem 0.6rem", background: "hsl(0 80% 60%)", color: "white" }}>Tentar Novamente</Link>
              <span style={{ fontSize: "0.7rem", color: "hsl(var(--fg2))" }}>ou ligue {supportConfig.support_msisdn}</span>
            </div>
          </div>
        )}

        {/* Activate banner for unpaid invites with NO pending/rejected payments */}
        {!inv.isPaid && (!inv.payment || (inv.payment.status !== "PENDING" && inv.payment.status !== "REJECTED")) && (
          <Link
            href={`/dashboard/${inv.id}/upgrade`}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              background: "linear-gradient(135deg, hsl(45 90% 55%/0.12), hsl(35 95% 60%/0.08))",
              border: "1px solid hsl(45 90% 55%/0.35)",
              borderRadius: "1rem",
              padding: "0.75rem 1rem",
              marginBottom: "0.75rem",
              textDecoration: "none",
              transition: "background 0.2s",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <Zap size={15} color="hsl(45 90% 40%)" />
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "hsl(45 90% 35%)" }}>Activar Convite</span>
            </div>
            <ChevronRight size={14} color="hsl(45 90% 40%)" />
          </Link>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <Link href={`/dashboard/${inv.id}`} className="btn btn-primary" style={{ flex: 1, color: "white", fontSize: "0.875rem", padding: "0.7rem 1rem" }}>
            Gerir <ChevronRight size={15} />
          </Link>
          <button 
            type="button"
            className="btn btn-ghost" 
            style={{ padding: "0.7rem 0.9rem", fontSize: "0.875rem" }}
            onClick={() => window.open(`/invite/${inv.id}`, "_blank")} 
            title="Ver convite"
          >
            <ExternalLink size={16} />
          </button>
          {inv.isPaid && (
            <button 
              type="button"
              className="btn btn-ghost" 
              style={{ padding: "0.7rem 0.9rem", fontSize: "0.875rem", color: "hsl(145 60% 40%)", border: "1px solid hsl(145 60% 50%/0.3)" }}
              onClick={() => window.open(`/dashboard/receipt/${inv.id}`, "_blank")} 
              title="Ver Recibo de Pagamento"
            >
              📄
            </button>
          )}
          <button
            type="button"
            style={{ padding: "0.7rem 0.9rem", borderRadius: "999px", border: "1px solid hsl(var(--border))", background: "transparent", cursor: "pointer", color: "hsl(0 80% 60%)", transition: "all 0.2s", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
            onMouseEnter={e => { e.currentTarget.style.background = "hsl(0 80% 60%/0.1)"; e.currentTarget.style.borderColor = "hsl(0 80% 60%/0.3)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "hsl(var(--border))"; }}
            onClick={onDelete} 
            title="Eliminar"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
