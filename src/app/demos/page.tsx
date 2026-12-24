import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import { getTemplate } from "@/lib/templates";
import { formatDate } from "@/lib/date-utils";
import TemplateMiniPreview from "@/components/templates/TemplateMiniPreview";
import BrandNav, { contactLabel } from "@/components/marketing/BrandNav";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { buildSalesContactUrl, getInstanceMode, getLandingContactMessage, getSalesContact, isBrandSite } from "@/lib/instance-mode";

export const metadata: Metadata = {
  title: "Exemplos de convites digitais de casamento e aniversário",
  description: "Vejam convites digitais de casamento e de aniversário em ação: um exemplo completo para cada modelo, com programa, confirmação de presença e mural.",
  alternates: {
    canonical: "/demos",
  },
};

export default function DemosPage() {
  const demos = Object.entries(DEMO_INVITATIONS);
  const mode = getInstanceMode();
  const brandSite = isBrandSite(mode);
  const selfService = mode === "platform";
  // On a couple's instance this gallery is reached from their dashboard (and
  // "/" there is only the personal-link page), so the brand links back to it,
  // and there is nobody to contact: each demo's own "Usar Este Modelo" copies it.
  const contactUrl = brandSite && !selfService ? buildSalesContactUrl(getSalesContact(), getLandingContactMessage()) : null;

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", color: "hsl(var(--fg))" }}>
      {/* The brand pages' quiet look (globals.css, html:has(.mkt-root)). */}
      <span className="mkt-root" hidden />

      <BrandNav contactUrl={contactUrl} selfService={selfService} homeHref={brandSite ? "/" : "/dashboard"} />

      <main className="templates-main demos-main">
        <header className="demos-head">
          <h1 className="demos-title">Um convite de exemplo para cada modelo</h1>
          <p className="demos-sub">
            Casamentos e aniversários. Cada um abre como o convite que os convidados recebem, com o programa, a confirmação de presença e o mural.
          </p>
        </header>

        <ul className="templates-grid demos-grid">
          {demos.map(([slug, inv]) => {
            const tmpl = getTemplate(inv.templateId || "onyx");
            return (
              <li key={slug}>
                <Link href={`/${slug}`} className="demo-card">
                  <div className="demo-card-preview" aria-hidden="true">
                    <TemplateMiniPreview
                      template={tmpl}
                      names={formatCoupleFirstNames(inv)}
                      date={formatDate(inv.eventDate)}
                      photo={tmpl.setup ? inv : null}
                      title={isBirthday(inv) ? "Aniversário" : inv.eventTitle || "Casamento"}
                    />
                  </div>
                  <div className="demo-card-foot">
                    <div>
                      <div className="demo-card-name">{tmpl.name} <ArrowRight size={14} aria-hidden="true" /></div>
                      <div className="demo-card-meta">{tmpl.category}</div>
                    </div>
                    <div className="demo-card-swatches" aria-hidden="true">
                      {[tmpl.colors.primary, tmpl.colors.secondary, tmpl.colors.accent].map((c, i) => (
                        <span key={i} style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                  {tmpl.about && <p className="demo-card-about">{tmpl.about}</p>}
                </Link>
              </li>
            );
          })}
        </ul>

        {(selfService || contactUrl) && (
          <section className="demos-next">
            <h2 className="demos-next-title">Gostaram de um?</h2>
            <p className="demos-sub">
              {selfService
                ? "Criem a conta e comecem com o modelo que escolheram."
                : "Digam-nos qual e criamos a vossa conta já com esse modelo."}
            </p>
            {selfService ? (
              <Link href="/criar-conta" className="btn btn-primary" style={{ color: "white" }}>Criar o meu convite <ArrowRight size={18} /></Link>
            ) : contactUrl && (
              <SalesContactLink href={contactUrl} placement="demos" className="btn btn-primary" style={{ color: "white" }}>
                {contactLabel(contactUrl)} <ArrowRight size={18} />
              </SalesContactLink>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
