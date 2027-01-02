import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { getTemplate } from "@/lib/templates";
import { invitationType } from "@/lib/invitation-types";
import { demoScreens } from "@/components/templates/DemoScreens";

/** The models shown, two weddings, a child's birthday and an adult's, as unlike each other as they come, and which of the
 * demo's two screens (public/demo-art/ecras) says most about it. Marfim is
 * left out: the hero and the features are already drawn in it; Mpingo Real has the couple's own words just below. */
export const SHOWCASE = [
  { slug: "demo-revista", screen: 0 },
  { slug: "demo-nossa-capulana", screen: 0 },
  { slug: "demo-princesa", screen: 0 },
  { slug: "demo-noite-de-festa", screen: 0 },
];

/**
 * The landing page's look at the designs, right after the hero: real screens
 * of four demos, each opening its demo, then the way to all of them.
 */
export default function ModelShowcase() {
  return (
    <section className="section" aria-labelledby="modelos-title">
      <div className="section-inner">
        <div className="section-center">
          <h2 id="modelos-title" className="section-title">Um modelo para cada festa</h2>
          <p className="section-sub">Abram um exemplo, tal como os convidados o vão ver.</p>
        </div>
        <ul className="models-row">
          {SHOWCASE.map(({ slug, screen }) => {
            const demo = DEMO_INVITATIONS[slug];
            return (
              <li key={slug}>
                <Link href={`/${slug}`} className="model-link">
                  <img src={demoScreens(slug)[screen]} alt="" width={375} height={700} loading="lazy" decoding="async" />
                  <span className="model-name">{getTemplate(demo.templateId ?? "").name}</span>
                  <span className="model-kind">{invitationType(demo) === "birthday" ? "Aniversário" : "Casamento"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p style={{ textAlign: "center", marginTop: "2.5rem" }}>
          <Link href="/demos" className="btn btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
            Ver todos os modelos <ArrowRight size={16} />
          </Link>
        </p>
      </div>
    </section>
  );
}
