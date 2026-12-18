import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Sparkles, ArrowRight } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { getTemplate } from "@/lib/templates";
import { LAYOUTS } from "@/lib/layouts";
import { formatDate } from "@/lib/date-utils";
import TemplateMiniPreview from "@/components/templates/TemplateMiniPreview";
import { getInstanceMode, isBrandSite } from "@/lib/instance-mode";

export const metadata: Metadata = {
  title: "Exemplos de Convites de Casamento Digitais",
  description: "Veja convites de casamento digitais reais em ação: um exemplo completo para cada modelo, com RSVP, mapa de mesas, mural e lista de presentes via M-Pesa e e-Mola.",
  alternates: {
    canonical: "/demos",
  },
};

export default function DemosPage() {
  const demos = Object.entries(DEMO_INVITATIONS);
  // On a couple's instance this gallery is reached from their dashboard (and
  // "/" there is only the personal-link page), so the brand links back to it.
  const homeHref = isBrandSite(getInstanceMode()) ? "/" : "/dashboard";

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
                <div style={{ height: 220, position: "relative", overflow: "hidden" }}>
                  <TemplateMiniPreview
                    template={tmpl}
                    names={formatCoupleFirstNames(inv)}
                    date={formatDate(inv.eventDate)}
                    title={inv.eventTitle || "Casamento"}
                  />
                </div>
                <div style={{ background: "hsl(var(--card))", padding: "0.875rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.9rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>{tmpl.name} <ArrowRight size={13} /></div>
                    <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>{tmpl.category} · Layout {LAYOUTS.find((l) => l.id === tmpl.styles.layout)?.label}</div>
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
