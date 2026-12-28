import Link from "next/link";
import { Check } from "lucide-react";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { salesWhatsAppNumber, type SalesContact } from "@/lib/instance-mode";
import { FREE_GUEST_LIMIT, formatMeticais, formatPlanPrice, planExtras, type PlanInfo } from "@/lib/plans";
import { retentionLength } from "@/lib/retention";

/** The free plan's card. Not one of /admin's plans: it's what an event has without one (src/lib/plan-limits.ts). */
const FREE_FEATURES = [
  "Enviam os convites do vosso próprio WhatsApp",
  "Acompanham vocês as confirmações, no painel",
  "Lista de convidados, mural e lista de presentes",
];

const cardStyle = { display: "flex", flexDirection: "column", gap: "0.6rem", padding: "1.5rem", borderRadius: "20px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", minWidth: 0 } as const;
const buttonRow = { marginTop: "auto", paddingTop: "1rem" } as const;

function CardHead({ name, audience, price }: { name: string; audience: string; price: string }) {
  return (
    <>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.15, margin: 0 }}>{name}</h3>
      {audience && <p className="pricing-muted" style={{ margin: 0, fontSize: "0.9rem" }}>{audience}</p>}
      <p style={{ margin: "0.25rem 0", fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, lineHeight: 1 }}>
        {price} <span style={{ fontFamily: "var(--font)", fontSize: "0.9rem", fontWeight: 600 }}>MZN</span>
      </p>
    </>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem", fontSize: "0.92rem" }}>
      {items.map((f) => (
        <li key={f} style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
          <Check size={16} aria-hidden="true" className="pricing-check" style={{ flexShrink: 0, marginTop: "0.2rem" }} />
          <span className="pricing-muted" style={{ minWidth: 0 }}>{f}</span>
        </li>
      ))}
    </ul>
  );
}

/** What more people or another day cost (planExtras()). */
function Extras({ plan }: { plan: PlanInfo }) {
  const extras = planExtras(plan);
  if (!extras) return null;
  const rows = [[`Mais ${formatMeticais(extras.people)} pessoas`, extras.price], ["Outro dia", extras.price]] as const;
  return (
    <dl className="pricing-extras" style={{ margin: "auto 0 0", paddingTop: "0.75rem", display: "grid", gap: "0.3rem", fontSize: "0.88rem" }}>
      {rows.map(([label, price]) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem" }}>
          <dt className="pricing-muted">{label}</dt>
          <dd style={{ margin: 0, fontWeight: 600, whiteSpace: "nowrap" }}>+{formatMeticais(price)} MZN</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The landing page's prices, on the shared app only: the free plan, then the
 * plans /admin marks to show (src/lib/public-plans.ts), in its order. One
 * payment per event, no subscription. Nothing when there are none, so the
 * brand-only site (no database) and a shared app without plans show no section.
 * A plan priced "from" (12 000+) has no price to pay yet, so its card asks us
 * for one on WhatsApp; under the cards, our number for any other question.
 */
export default function PricingSection({ plans, sales }: { plans: PlanInfo[]; sales?: SalesContact }) {
  if (plans.length === 0) return null;
  const contact = (message: string) => (sales ? salesWhatsAppNumber(sales, message) : null);
  const question = contact("Olá! Tenho uma dúvida sobre os preços do Vitana.rsvp.");
  const kept = (planId: string | null) => `Disponível até ${retentionLength({ planId })} depois do evento`;
  return (
    <section id="precos" className="section" aria-labelledby="precos-title">
      <div className="section-inner">
        <div className="section-center">
          <h2 id="precos-title" className="section-title">Preços</h2>
          <p className="section-sub">Grátis até {FREE_GUEST_LIMIT} pessoas. Com um plano pago, a Vitana envia por vocês: um pagamento por evento, sem mensalidade.</p>
        </div>
        <ul className="pricing-grid" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 225px), 1fr))" }}>
          <li className="pricing-card" style={cardStyle}>
            <CardHead name="Grátis" audience={`Até ${FREE_GUEST_LIMIT} pessoas`} price="0" />
            <Features items={[...FREE_FEATURES, kept(null)]} />
            <div style={buttonRow}>
              <Link href="/criar-conta" className="btn btn-ghost" style={{ width: "100%" }}>Começar grátis</Link>
            </div>
          </li>
          {plans.map((p) => {
            const quote = p.priceFrom ? contact(`Olá! Gostaria de um orçamento para o plano ${p.name}.`) : null;
            return (
              <li key={p.id} className={p.highlighted ? "pricing-card pricing-card-hi" : "pricing-card"} style={cardStyle}>
                {p.highlighted && <span className="pricing-tag" style={{ alignSelf: "flex-start", fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.6rem", borderRadius: 999 }}>Recomendado</span>}
                <CardHead name={p.name} audience={p.audience} price={formatPlanPrice(p)} />
                <Features items={[...p.features, kept(p.id)]} />
                <Extras plan={p} />
                {quote && (
                  <div style={buttonRow}>
                    <SalesContactLink href={quote.href} placement="pricing" className="btn btn-ghost" style={{ width: "100%" }}>Pedir orçamento</SalesContactLink>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="pricing-muted" style={{ textAlign: "center", fontSize: "0.9rem", maxWidth: "68ch", margin: "1.5rem auto 0", textWrap: "pretty" }}>
          Contamos pessoas, não convites: uma família de 4 conta como 4. Comecem no plano Grátis e mudem quando quiserem, no painel. Pagamento por M-Pesa, e-Mola ou transferência.
        </p>
        {question && (
          <p style={{ textAlign: "center", marginTop: "0.5rem" }}>
            Dúvidas sobre os preços? Falem connosco no WhatsApp:{" "}
            <SalesContactLink href={question.href} placement="pricing" className="pricing-contact">{question.label}</SalesContactLink>
          </p>
        )}
      </div>
    </section>
  );
}
