"use client";
import React from "react";
import Link from "next/link";
import { Search, LayoutGrid, Plus } from "lucide-react";

interface EmptyInvitationsStateProps {
  hasInvitations: boolean;
}

export default function EmptyInvitationsState({ hasInvitations }: EmptyInvitationsStateProps) {
  return (
    <div style={{ textAlign: "center", padding: "6rem 2rem" }}>
      <div style={{ width: "6rem", height: "6rem", borderRadius: "2rem", background: "linear-gradient(135deg, hsl(var(--p)/0.15), hsl(var(--p2)/0.1))", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
        {hasInvitations ? <Search size={36} style={{ color: "hsl(var(--p))", opacity: 0.5 }} /> : <LayoutGrid size={36} style={{ color: "hsl(var(--p))" }} />}
      </div>
      <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "1rem" }}>
        {hasInvitations ? "Nenhum resultado" : "Sem convites ainda"}
      </h2>
      <p style={{ color: "hsl(var(--fg2))", maxWidth: 420, margin: "0 auto 2.5rem", lineHeight: 1.7 }}>
        {hasInvitations
          ? "Nenhum convite corresponde à sua pesquisa."
          : "Crie o seu primeiro convite de casamento digital e comece a partilhar com os seus convidados."}
      </p>
      {!hasInvitations && (
        <Link href="/onboarding" className="btn btn-primary" style={{ color: "white", fontSize: "1rem", padding: "1rem 2.5rem" }}>
          <Plus size={18} /> Criar Primeiro Convite
        </Link>
      )}
    </div>
  );
}
