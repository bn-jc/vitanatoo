import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { getTemplate } from "@/lib/templates";

export interface Quote {
  /** The section's heading. */
  title: string;
  /** One entry per paragraph. */
  text: string[];
  /** Who said it, as they agreed to be named. */
  name: string;
  event: string;
  photo: string;
  /** Shown before this day only (YYYY-MM-DD): for a photo that is deleted with
   * their invitation after the event (src/lib/retention.ts). */
  photoUntil?: string;
  /** The demo of the template they chose: never their own invitation. */
  demoSlug: string;
}

/** Approved word for word by the couple: change nothing here without asking them.
 * It's headed as a real wedding, not as an independent customer's review. */
export const CUSTOMER_QUOTE: Quote = {
  title: "Um casamento com a Vitana",
  text: ["Casámos em dois dias e tratámos de tudo na Vitana: os convites, as confirmações e as mesas. Os convidados responderam pelo WhatsApp e ainda guardamos as mensagens que nos deixaram."],
  name: "Luísa & Benjamim",
  event: "Casamento de dois dias, novembro de 2026",
  photo: "https://pub-769b5e0573c04c7d871f6361ef6784ae.r2.dev/users/cmuei70o3000001rj46eobsn8/wTpJ9oUW-p5cBpdG0wIvp.jpeg",
  demoSlug: "demo-mpingo",
};

/** A customer's own words, sent to us, but for "Vitana" where they named Benjamim
 * (his choice): change nothing else here without asking them.
 * The photo is the one of the parents alone, so the child's face isn't on our page. */
export const BIRTHDAY_QUOTE: Quote = {
  title: "Um aniversário com a Vitana",
  text: [
    "Depois de 15 anos de espera, fé, oração e perseverança, celebrar o primeiro aniversário da nossa filha Anniyah tem um significado que vai muito além de uma simples festa.",
    "Foi por isso que entrámos em contacto com a Vitana, que conseguiu traduzir toda a nossa emoção num convite digital simplesmente maravilhoso! Desde o primeiro momento em que vimos o convite, ficámos encantados com a criatividade, a elegância, a interatividade e o cuidado com cada detalhe.",
    "Não é apenas um convite, é uma verdadeira experiência que conta um pedacinho da nossa história.",
    "Vitana, muito obrigada por teres dado vida à nossa visão e por teres tornado este momento tão especial ainda mais memorável.",
    "Recomendamos de coração os serviços da Vitana RSVP a todos aqueles que desejam celebrar os seus momentos especiais de uma forma única e inesquecível. ❤️",
  ],
  name: "Beauty & Júlio Matlombe",
  event: "Pais da Anniyah Ndzalama",
  photo: "https://pub-769b5e0573c04c7d871f6361ef6784ae.r2.dev/platform/users/cmy5p9g7o000001l92t3fdwt7/X2dPkaQsNJh5aoYUn22Gm.w800.webp",
  photoUntil: "2027-02-20",
  demoSlug: "demo-princesa",
};

/** Real customers in their own words, right after the models, with the template they chose to open. */
export default function CustomerQuote({ quote = CUSTOMER_QUOTE }: { quote?: Quote | null }) {
  if (!quote) return null;
  const template = getTemplate(DEMO_INVITATIONS[quote.demoSlug].templateId!).name;
  const titleId = `real-${quote.demoSlug}`;
  const showPhoto = !quote.photoUntil || new Date().toISOString().slice(0, 10) < quote.photoUntil;
  return (
    <section className="section" aria-labelledby={titleId}>
      <div className={showPhoto ? "section-inner real-wedding" : "section-inner"} style={showPhoto ? undefined : { maxWidth: 760 }}>
        {/* A plain img: the photo is on the couple's storage, which next/image would need configured. */}
        {showPhoto && <img className="real-wedding-photo" src={quote.photo} alt={quote.name} width={600} height={600} loading="lazy" decoding="async" />}
        <div>
          <h2 id={titleId} className="section-title" style={{ textAlign: "left" }}>{quote.title}</h2>
          <figure style={{ margin: "1.5rem 0 0" }}>
            <blockquote style={{ margin: 0, display: "grid", gap: "0.9rem", fontSize: quote.text.length > 1 ? "1.05rem" : "clamp(1.1rem, 1.7vw, 1.3rem)", lineHeight: 1.65, textWrap: "pretty" }}>
              {quote.text.map((paragraph, i) => (
                <p key={paragraph} style={{ margin: 0 }}>{i === 0 && "«"}{paragraph}{i === quote.text.length - 1 && "»"}</p>
              ))}
            </blockquote>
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
