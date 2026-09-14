"use client";
import Link from "next/link";
import { ExternalLink, Share2, Users, BookOpen, Settings, Calendar } from "lucide-react";
import { type Invitation } from "@/lib/invitations";
import { type Template } from "@/lib/templates";

function formatDateBeautifully(dateStr: string | undefined): string {
  if (!dateStr) return "Data a definir";
  try {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const monthIdx = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);

      const d = new Date(year, monthIdx, day);
      if (isNaN(d.getTime())) return dateStr;

      const months = [
        "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
        "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
      ];
      const month = months[monthIdx];

      const weekdays = [
        "Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira",
        "Quinta-feira", "Sexta-feira", "Sábado"
      ];
      const weekday = weekdays[d.getDay()];

      return `${weekday}, ${day} de ${month} de ${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

interface InvitationHeroBannerProps {
  inv: Invitation;
  invitationId: string;
  template: Template;
  copiedLink: boolean;
  onShare: () => void;
}

export default function InvitationHeroBanner({ inv, invitationId, template, copiedLink, onShare }: InvitationHeroBannerProps) {
  return (
    <div style={{ borderRadius: "1.75rem", overflow: "hidden", marginBottom: "2rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}>
      {/* Hero image */}
      <div style={{ position: "relative", height: 200 }}>
        <img src={inv.splashImage || "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070"} alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.85), transparent)" }} />
        <div className="banner-hero-title" style={{ position: "absolute", bottom: "1.5rem", left: "2rem" }}>
          <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 700, color: "white", marginBottom: "0.35rem" }}>
            {inv.title}
          </h2>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", fontWeight: 600, color: "hsl(var(--p))" }}>
            <Calendar size={14} /> {formatDateBeautifully(inv.eventDate)}
            {inv.location && <span style={{ color: "rgba(255,255,255,0.6)" }}> · {inv.location}</span>}
          </div>
        </div>
      </div>

      {/* Action bar */}
      <div className="banner-actions-row" style={{ padding: "1rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div className="banner-action-buttons" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link href={`/invite/${inv.id}`} target="_blank" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
            <ExternalLink size={15} /> Ver Convite
          </Link>
          <button
            className="btn btn-ghost"
            style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
            onClick={onShare}
            title="Partilhar convite"
          >
            <Share2 size={15} /> {copiedLink ? "Copiado!" : "Partilhar"}
          </button>
          <Link href={`/dashboard/${invitationId}/guests`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
            <Users size={15} /> Convidados &amp; Mesas
          </Link>
          <Link href={`/dashboard/${invitationId}/messages`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
            <BookOpen size={15} /> Mural
          </Link>
          <Link href={`/dashboard/${invitationId}/settings`} className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
            <Settings size={15} /> Configurações
          </Link>
        </div>
        {/* Template indicator */}
        <Link href={`/templates?invId=${inv.id}`} className="banner-template-badge hover-scale" style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.78rem", fontWeight: 700, color: "hsl(var(--fg2))", textDecoration: "none", cursor: "pointer", padding: "0.35rem 0.75rem", borderRadius: "999px", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))", transition: "all 0.2s" }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: `linear-gradient(135deg, ${template.colors.primary}, ${template.colors.secondary})` }} />
          Tema: <span style={{ color: "hsl(var(--p))" }}>{template.name}</span>
        </Link>
      </div>
    </div>
  );
}
