"use client";
import Link from "next/link";
import { ArrowLeft, Layout, Users } from "lucide-react";

interface GuestManagementPromoCardProps {
  invitationId: string;
  totalGuests: number;
  confirmed: number;
  pending: number;
}

export default function GuestManagementPromoCard({ invitationId, totalGuests, confirmed, pending }: GuestManagementPromoCardProps) {
  return (
    <div className="glass editor-glass-container" style={{ padding: "2.5rem", borderRadius: "2.5rem", border: `1px solid hsl(var(--p)/0.2)`, background: "linear-gradient(135deg, hsl(var(--card)), hsl(var(--bg2)))" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "2rem", flexWrap: "wrap" }}>
        <div className="editor-glass-content" style={{ flex: 1, minWidth: "min(100%, 300px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "hsl(var(--p))", fontWeight: 800, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "0.75rem" }}>
            <Users size={16} /> Gestão de Presenças
          </div>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "1rem" }}>Organize os seus Convidados</h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "1.1rem", lineHeight: 1.6, marginBottom: "2rem" }}>
            Gira a lista de convidados, controle as confirmações de presença (RSVP) e organize a disposição das mesas do seu casamento em um só lugar.
          </p>

          <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2.5rem" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: 800 }}>{totalGuests}</div>
              <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Total</div>
            </div>
            <div style={{ width: 1, height: 40, background: "hsl(var(--border))" }} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(145 60% 50%)" }}>{confirmed}</div>
              <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Confirmados</div>
            </div>
            <div style={{ width: 1, height: 40, background: "hsl(var(--border))" }} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(var(--p))" }}>{pending}</div>
              <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Pendentes</div>
            </div>
          </div>

          <Link href={`/dashboard/${invitationId}/guests`} className="btn btn-primary" style={{ color: "white", padding: "1rem 2.5rem", fontSize: "1rem" }}>
            Abrir Gestão de Convidados <ArrowLeft size={20} style={{ transform: "rotate(180deg)" }} />
          </Link>
        </div>

        <div className="hide-mobile" style={{ width: "240px", aspectRatio: "1", borderRadius: "2rem", background: "hsl(var(--p)/0.05)", border: "2px dashed hsl(var(--p)/0.2)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, opacity: 0.1, backgroundImage: `radial-gradient(hsl(var(--p)) 1px, transparent 1px)`, backgroundSize: "20px 20px" }} />
          <div style={{ textAlign: "center", zIndex: 1 }}>
            <div style={{ width: 80, height: 80, borderRadius: "50%", background: "hsl(var(--p))", color: "white", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem", boxShadow: "0 20px 40px hsl(var(--p)/0.3)" }}>
              <Layout size={32} />
            </div>
            <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "hsl(var(--p))" }}>Mapa de Mesas</div>
          </div>
        </div>
      </div>
    </div>
  );
}
