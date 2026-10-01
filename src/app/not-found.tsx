import Link from "next/link";
import { Heart, Home, ArrowLeft } from "lucide-react";
import { connection } from "next/server";
import { getInstanceMode } from "@/lib/instance-mode";
import InviteNotFound from "@/components/instance/InviteNotFound";

export default async function NotFound() {
  // Read INSTANCE_MODE per request, not at build: one image serves both modes.
  await connection();
  // On a couple's instance whoever hits a dead link is almost always a guest,
  // so they get the guest-facing page — no dashboard or home links.
  if (getInstanceMode() === "couple") return <InviteNotFound />;

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem", position: "relative", overflow: "hidden" }}>
      {/* Mesh Background */}
      <div className="mesh-bg" />

      {/* Branded 404 Card */}
      <div className="terms-card anim-up" style={{ maxWidth: "520px", textAlign: "center", padding: "3.5rem 2rem", position: "relative", zIndex: 10 }}>
        {/* Heart Icon */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "2rem" }}>
          <div className="brand-icon anim-float" style={{ width: "4rem", height: "4rem", borderRadius: "1.25rem" }}>
            <Heart fill="white" color="white" size={26} />
          </div>
        </div>

        {/* 404 Headline */}
        <div style={{ display: "inline-flex", background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", borderRadius: "999px", padding: "0.35rem 1rem", fontSize: "0.78rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: "1.5rem" }}>
          Erro 404 • Não Encontrado
        </div>

        <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2rem, 4vw, 2.75rem)", fontWeight: 700, marginBottom: "1rem", lineHeight: 1.15 }}>
          Página não encontrada
        </h1>

        <p style={{ color: "hsl(var(--fg2))", fontSize: "1rem", lineHeight: 1.7, marginBottom: "2.5rem", maxWidth: "400px", margin: "0 auto 2.5rem" }}>
          O convite ou página que procura não existe, foi movido ou já não se encontra disponível nos nossos servidores.
        </p>

        {/* Action Buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", maxWidth: "320px", margin: "0 auto" }}>
          <Link href="/dashboard" className="btn btn-primary" style={{ color: "white", justifyContent: "center", padding: "0.9rem", fontSize: "0.95rem" }}>
            <Home size={18} /> Ir para o Painel
          </Link>
          <Link href="/" className="btn btn-ghost" style={{ justifyContent: "center", padding: "0.9rem", fontSize: "0.95rem" }}>
            <ArrowLeft size={18} /> Voltar ao Início
          </Link>
        </div>
      </div>
    </div>
  );
}
