"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { posthog } from "@/lib/posthog-client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
    if (posthog.__loaded) posthog.captureException(error);
  }, [error]);

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem", position: "relative", overflow: "hidden" }}>
      {/* Mesh Background */}
      <div className="mesh-bg" />

      {/* Branded Error Card */}
      <div className="terms-card anim-up" style={{ maxWidth: "520px", textAlign: "center", padding: "3.5rem 2rem", position: "relative", zIndex: 10 }}>
        {/* Warning Icon */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "2rem" }}>
          <div className="brand-icon" style={{ width: "4rem", height: "4rem", borderRadius: "1.25rem", background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.25)" }}>
            <AlertTriangle color="#EF4444" size={26} />
          </div>
        </div>

        {/* Headline */}
        <div style={{ display: "inline-flex", background: "rgba(239, 68, 68, 0.1)", color: "#EF4444", borderRadius: "999px", padding: "0.35rem 1rem", fontSize: "0.78rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: "1.5rem" }}>
          Erro Inesperado
        </div>

        <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2rem, 4vw, 2.75rem)", fontWeight: 700, marginBottom: "1rem", lineHeight: 1.15 }}>
          Algo correu mal!
        </h1>

        <p style={{ color: "hsl(var(--fg2))", fontSize: "1rem", lineHeight: 1.7, marginBottom: "2.5rem", maxWidth: "400px", margin: "0 auto 2.5rem" }}>
          Lamentamos o inconveniente. Ocorreu um erro inesperado ao processar o seu pedido nos nossos servidores.
        </p>

        {/* Action Buttons */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", maxWidth: "320px", margin: "0 auto" }}>
          <button onClick={() => reset()} className="btn btn-primary" style={{ color: "white", justifyContent: "center", padding: "0.9rem", fontSize: "0.95rem" }}>
            <RotateCcw size={18} /> Tentar Novamente
          </button>
          <Link href="/" className="btn btn-ghost" style={{ justifyContent: "center", padding: "0.9rem", fontSize: "0.95rem" }}>
            <Home size={18} /> Voltar ao Início
          </Link>
        </div>
      </div>
    </div>
  );
}
