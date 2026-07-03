"use client";
import React from "react";
import Link from "next/link";
import { Search, Heart, Plus, Users, Share2, Palette } from "lucide-react";

interface EmptyInvitationsStateProps {
  hasInvitations: boolean;
}

const benefits = [
  { icon: Palette, label: "Templates exclusivos", desc: "Escolha entre designs premium" },
  { icon: Users, label: "Gestão de convidados", desc: "Acompanhe RSVPs em tempo real" },
  { icon: Share2, label: "Link partilhável", desc: "Envie por WhatsApp ou redes sociais" },
];

export default function EmptyInvitationsState({ hasInvitations }: EmptyInvitationsStateProps) {
  return (
    <div style={{ textAlign: "center", padding: "4rem 1.5rem 3rem" }}>
      <div
        className="anim-float"
        style={{
          width: "5rem", height: "5rem",
          borderRadius: "1.5rem",
          background: "linear-gradient(135deg, hsl(var(--p)/0.15), hsl(var(--p2)/0.1))",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 1.5rem",
          boxShadow: "0 8px 32px hsl(var(--p)/0.12)",
        }}
      >
        {hasInvitations
          ? <Search size={28} style={{ color: "hsl(var(--p))", opacity: 0.6 }} />
          : <Heart size={28} style={{ color: "hsl(var(--p))" }} fill="hsl(var(--p))" />
        }
      </div>

      <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.6rem", fontWeight: 700, marginBottom: "0.75rem" }}>
        {hasInvitations ? "Nenhum resultado" : "Comece o seu convite"}
      </h2>
      <p style={{ color: "hsl(var(--fg2))", maxWidth: 380, margin: "0 auto 2rem", lineHeight: 1.7, fontSize: "0.95rem" }}>
        {hasInvitations
          ? "Nenhum convite corresponde à sua pesquisa. Experimente outros termos."
          : "Crie o seu primeiro convite digital e partilhe o grande dia com quem ama."}
      </p>

      {!hasInvitations && (
        <>
          <Link href="/onboarding" className="btn btn-primary" style={{ color: "white", fontSize: "1rem", padding: "0.875rem 2rem", marginBottom: "2.5rem" }}>
            <Plus size={18} /> Criar Primeiro Convite
          </Link>

          {/* Benefit bullets */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "0.75rem",
            maxWidth: 520,
            margin: "0 auto",
          }}>
            {benefits.map((b, i) => (
              <div
                key={i}
                className="anim-up"
                style={{
                  animationDelay: `${0.1 + i * 0.08}s`,
                  background: "hsl(var(--card2))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "1.25rem",
                  padding: "1rem",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "0.5rem",
                  textAlign: "center",
                }}
              >
                <div style={{
                  width: "2.25rem", height: "2.25rem",
                  borderRadius: "0.75rem",
                  background: "linear-gradient(135deg, hsl(var(--p)/0.15), hsl(var(--p2)/0.1))",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "hsl(var(--p))",
                }}>
                  <b.icon size={16} />
                </div>
                <div>
                  <div style={{ fontSize: "0.8rem", fontWeight: 700, marginBottom: "0.1rem" }}>{b.label}</div>
                  <div style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
