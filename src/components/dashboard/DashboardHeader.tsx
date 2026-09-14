"use client";
import Link from "next/link";
import { Heart, ArrowLeft, ExternalLink } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { type Invitation } from "@/lib/invitations";

interface DashboardHeaderProps {
  inv: Invitation;
  onTogglePublish: () => void;
}

export default function DashboardHeader({ inv, onTogglePublish }: DashboardHeaderProps) {
  return (
    <header className="dash-header">
      <div className="dash-header-inner">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href="/dashboard" className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
            <ArrowLeft size={15} /> <span className="hide-mobile">Todos os Convites</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
          </Link>
          <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
          <Link href="/dashboard" className="brand hide-mobile">
            <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
            <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
          </Link>
        </div>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <ThemeToggle />
          <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
          <button
            className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
            onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
            <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
          </button>
          <button
            className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
            onClick={onTogglePublish}>
            {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
          </button>
        </div>
      </div>
    </header>
  );
}
