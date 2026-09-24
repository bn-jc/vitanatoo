import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Sparkles, ArrowRight } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getInstanceMode } from "@/lib/instance-mode";

export const metadata: Metadata = {
  title: "Exemplos de Convite",
  description: "Veja o Vitana.rsvp em ação: um convite de exemplo, totalmente funcional, para cada template disponível.",
  alternates: {
    canonical: "/demos",
  },
};

export default function DemosPage() {
  const demos = Object.entries(DEMO_INVITATIONS);
  // On a couple's instance this gallery is reached from their dashboard (and
  // "/" there is only the personal-link page), so the brand links back to it.
  const homeHref = getInstanceMode() === "marketing" ? "/" : "/dashboard";

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", color: "hsl(var(--fg))" }}>
      <div className="mesh-bg" />

      <header className="nav">
        <div className="nav-inner">
          <Link href={homeHref} className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
        </div>
      </header>

      <main className="templates-main">
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <div className="section-eyebrow" style={{ marginBottom: "1rem" }}>
            <Sparkles size={13} /> {demos.length} Exemplos Disponíveis
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2rem,5vw,3.5rem)", fontWeight: 700, marginBottom: "1rem" }}>
            Veja o Vitana.rsvp <span className="grad">em ação</span>
          </h1>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "1.1rem", maxWidth: 560, margin: "0 auto" }}>
            Cada exemplo é um convite real e completo — RSVP, mural, mapa de mesas e lista de presentes incluídos. Explore o template que mais se identifica com o vosso estilo.
          </p>
        </div>

        <div className="templates-grid">
          {demos.map(([slug, inv]) => {
            const tmpl = getTemplate(inv.templateId || "onyx");
            return (
              <Link
                key={slug}
                href={`/${slug}`}
                style={{ display: "block", textDecoration: "none", color: "inherit", borderRadius: "1.5rem", overflow: "hidden", border: "2px solid hsl(var(--border))", transition: "transform 0.2s, box-shadow 0.2s" }}
                className="demo-card"
              >
                <div style={{ height: 220, background: tmpl.colors.bg, padding: "1.25rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.5rem", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", background: tmpl.colors.primary, opacity: 0.08, top: -60, right: -60 }} />
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                    <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${tmpl.colors.primary}30`, border: `2px solid ${tmpl.colors.primary}50`, transform: "rotate(-4deg)" }} />
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: tmpl.colors.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Heart fill="white" color="white" size={12} />
                    </div>
                    <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${tmpl.colors.secondary}30`, border: `2px solid ${tmpl.colors.secondary}50`, transform: "rotate(4deg)" }} />
                  </div>
                  <div style={{ fontFamily: tmpl.fonts.heading, color: tmpl.colors.text, fontSize: "1.3rem", fontWeight: 700, textAlign: "center", lineHeight: 1.1 }}>
                    {inv.eventTitle || "Casamento"}
                  </div>
                  <div style={{ fontFamily: tmpl.fonts.body, color: tmpl.colors.primary, fontSize: "0.75rem", fontWeight: 700 }}>
                    {inv.brideName} &amp; {inv.groomName}
                  </div>
                  <div style={{ marginTop: "0.5rem", padding: "0.4rem 1rem", background: tmpl.colors.primary, color: "white", borderRadius: "999px", fontSize: "0.6rem", fontWeight: 800, display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                    Ver Convite <ArrowRight size={11} />
                  </div>
                </div>
                <div style={{ background: "hsl(var(--card))", padding: "0.875rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{tmpl.name}</div>
                    <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>{tmpl.category}</div>
                  </div>
                  <div style={{ display: "flex", gap: "0.3rem" }}>
                    {[tmpl.colors.primary, tmpl.colors.secondary, tmpl.colors.accent].map((c, i) => (
                      <div key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: c, border: "1px solid rgba(255,255,255,0.1)" }} />
                    ))}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>

      <style>{`
        .demo-card:hover { transform: translateY(-4px); box-shadow: 0 20px 40px rgba(0,0,0,0.12); }
      `}</style>
    </div>
  );
}
