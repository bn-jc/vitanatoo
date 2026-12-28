export interface Quote {
  text: string;
  /** Who said it, as they agreed to be named. */
  name: string;
  /** What they used it for, e.g. "Casamento de dois dias, em Maputo". */
  event: string;
}

/** A real customer's own words, with their agreement to be named here: never
 * written or improved by us. Null until we have both. */
export const CUSTOMER_QUOTE: Quote | null = null;

/** One customer in their own words, just before the prices. Nothing without a quote. */
export default function CustomerQuote({ quote = CUSTOMER_QUOTE }: { quote?: Quote | null }) {
  if (!quote) return null;
  return (
    <section className="section" aria-label="O que dizem os nossos clientes">
      <figure className="section-inner" style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
        <blockquote style={{ margin: 0, fontFamily: "var(--serif)", fontSize: "clamp(1.4rem, 3vw, 2rem)", fontWeight: 600, lineHeight: 1.35, textWrap: "balance" }}>«{quote.text}»</blockquote>
        <figcaption style={{ marginTop: "1.25rem", fontSize: "1rem" }}>
          <strong>{quote.name}</strong>
          <span style={{ display: "block", color: "hsl(var(--fg2))" }}>{quote.event}</span>
        </figcaption>
      </figure>
    </section>
  );
}
