import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { getTemplate } from "@/lib/templates";

export interface Quote {
  text: string;
  /** Who said it, as they agreed to be named. */
  name: string;
  event: string;
  photo: string;
  /** The demo of the template they chose: never their own invitation. */
  demoSlug: string;
}

/** Approved word for word by the couple: change nothing here without asking them.
 * It's headed as a real wedding, not as an independent customer's review. */
export const CUSTOMER_QUOTE: Quote = {
  text: "Casámos em dois dias e tratámos de tudo na Vitana: os convites, as confirmações e as mesas. Os convidados responderam pelo WhatsApp e ainda guardamos as mensagens que nos deixaram.",
  name: "Luísa & Benjamim",
  event: "Casamento de dois dias, novembro de 2026",
  photo: "https://pub-769b5e0573c04c7d871f6361ef6784ae.r2.dev/users/cmuei70o3000001rj46eobsn8/wTpJ9oUW-p5cBpdG0wIvp.jpeg",
  demoSlug: "demo-mpingo",
};

/** A real couple in their own words, just before the prices, with the template they chose to open. */
export default function CustomerQuote({ quote = CUSTOMER_QUOTE }: { quote?: Quote | null }) {
  if (!quote) return null;
  const template = getTemplate(DEMO_INVITATIONS[quote.demoSlug].templateId!).name;
  return (
    <section className="section" aria-labelledby="real-title">
      <div className="section-inner real-wedding">
        {/* A plain img: the photo is on the couple's storage, which next/image would need configured. */}
        <img className="real-wedding-photo" src={quote.photo} alt={quote.name} width={600} height={600} loading="lazy" decoding="async" />
        <div>
          <h2 id="real-title" className="section-title" style={{ textAlign: "left" }}>Um casamento com a Vitana</h2>
          <figure style={{ margin: "1.5rem 0 0" }}>
            <blockquote style={{ margin: 0, fontSize: "clamp(1.1rem, 1.7vw, 1.3rem)", lineHeight: 1.65, textWrap: "pretty" }}>«{quote.text}»</blockquote>
            <figcaption style={{ marginTop: "1.1rem", fontSize: "1rem" }}>
              <strong>{quote.name}</strong>
              <span style={{ display: "block", color: "hsl(var(--fg2))" }}>{quote.event}. Escolheram o modelo {template}.</span>
            </figcaption>
          </figure>
          <Link href={`/${quote.demoSlug}`} className="btn btn-ghost" style={{ marginTop: "1.75rem" }}>Ver o modelo {template} <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
  );
}
