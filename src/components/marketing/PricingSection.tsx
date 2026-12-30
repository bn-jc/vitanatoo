import { Check } from "lucide-react";
import ChoosePlanLink from "@/components/marketing/ChoosePlanLink";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { salesWhatsAppNumber, type SalesContact } from "@/lib/instance-mode";
import { FREE_GUEST_LIMIT, formatMeticais, formatPlanPrice, isByQuote, planExtras, type PlanInfo } from "@/lib/plans";
import { retentionLength } from "@/lib/retention";

/** The free plan's card. Not one of /admin's plans: it's what an event has without one (src/lib/plan-limits.ts). */
const FREE_FEATURES = [
  "Enviam os convites do vosso próprio WhatsApp",
  "Acompanham vocês as confirmações, no painel",
  "Lista de convidados, mural e lista de presentes",
];

/** Paying for a plan, as PlanNotice then asks for it on the dashboard. */
const PAY_STEPS = [
  ["Criem o convite grátis", "Sem pagar nada para começar."],
  ["Paguem quando quiserem", "Por M-Pesa, e-Mola ou transferência."],
  ["Enviem o comprovativo", "Pelo WhatsApp. Ativamos o vosso plano."],
] as const;

const cardStyle = { display: "flex", flexDirection: "column", gap: "0.6rem", padding: "1.5rem", borderRadius: "20px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", minWidth: 0 } as const;
const buttonRow = { marginTop: "auto", paddingTop: "0.75rem" } as const;
const nameStyle = { fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.15, margin: 0 } as const;

/** `price` null: by quote, said in words. */
function PlanPrice({ audience, price }: { audience: string; price: string | null }) {
  return (
    <>
      {audience && <p style={{ margin: 0, fontSize: "1rem", fontWeight: 600 }}>{audience}</p>}
      <p className="pricing-price" style={{ margin: "0.25rem 0", fontFamily: "var(--serif)", fontSize: price === null ? "1.6rem" : "2rem", fontWeight: 700, lineHeight: 1 }}>
        {price === null ? "Sob orçamento" : <>{price} <span style={{ fontFamily: "var(--font)", fontSize: "0.9rem", fontWeight: 600 }}>MZN</span></>}
      </p>
    </>
  );
}

function Features({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={className} style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem 1.25rem", fontSize: "0.95rem" }}>
      {items.map((f) => (
        <li key={f} style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
          <Check size={16} aria-hidden="true" className="pricing-check" style={{ flexShrink: 0, marginTop: "0.25rem" }} />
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
    <dl className="pricing-extras" style={{ margin: 0, paddingTop: "0.75rem", display: "grid", gap: "0.3rem", fontSize: "0.88rem" }}>
      {rows.map(([label, price]) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem" }}>
          <dt className="pricing-muted">{label}</dt>
          <dd style={{ margin: 0, fontWeight: 600, whiteSpace: "nowrap" }}>+{formatMeticais(price)} MZN</dd>
        </div>
      ))}
    </dl>
  );
}

/** A paid plan's card, listing only what it has beyond `shared`. */
function PlanCard({ plan: p, shared, sales }: { plan: PlanInfo; shared: string[]; sales?: SalesContact }) {
  const quote = p.priceFrom && sales ? salesWhatsAppNumber(sales, `Olá! Gostaria de um orçamento para o plano ${p.name}.`) : null;
  const own = p.features.filter((f) => !shared.includes(f));
  return (
    <li className={p.highlighted ? "pricing-card pricing-card-hi" : "pricing-card"} style={{ ...cardStyle, position: "relative" }}>
      {p.highlighted && <span className="pricing-tag">Recomendado</span>}
      <div>
        <h4 style={{ ...nameStyle, marginBottom: "0.6rem" }}>{p.name}</h4>
        <PlanPrice audience={p.audience} price={isByQuote(p) ? null : formatPlanPrice(p)} />
      </div>
      {own.length > 0 && <Features items={own} />}
      <Extras plan={p} />
      {(quote || !p.priceFrom) && (
        <div className="pricing-action" style={buttonRow}>
          {quote
            ? <SalesContactLink href={quote.href} placement="pricing" className="btn btn-ghost" style={{ width: "100%" }}>Pedir orçamento</SalesContactLink>
            : <ChoosePlanLink plan={p.name} className="btn btn-ghost">Escolher {p.name}</ChoosePlanLink>}
        </div>
      )}
    </li>
  );
}

/**
 * The landing page's prices, on the shared app only: the free plan, then the
 * plans /admin marks to show (src/lib/public-plans.ts), in its order. One
 * payment per event, no subscription. Nothing when there are none, so the
 * brand-only site (no database) and a shared app without plans show no section.
 * What every paid plan includes is said once, above their cards, which are
 * left with what tells them apart: people, price and extras. Each card's
 * button leads to signing up with that plan; one priced "from" (12 000+) or by quote has
 * no price to pay yet, so its card asks us for one on WhatsApp and lies across
 * the page under the others; under the cards, our number for any other question.
 */
export default function PricingSection({ plans, sales }: { plans: PlanInfo[]; sales?: SalesContact }) {
  if (plans.length === 0) return null;
  const question = sales ? salesWhatsAppNumber(sales, "Olá! Tenho uma dúvida sobre os preços do Vitana.rsvp.") : null;
  const kept = (planId: string | null) => `Disponível até ${retentionLength({ planId })} depois do evento`;
  const fixed = plans.filter((p) => !p.priceFrom);
  const inGrid = fixed.length > 0 ? fixed : plans;
  const quoted = fixed.length > 0 ? plans.filter((p) => p.priceFrom) : [];
  const shared = inGrid[0].features.filter((f) => inGrid.every((p) => p.features.includes(f)));
  return (
    <section id="precos" className="section" aria-labelledby="precos-title">
      <div className="section-inner">
        <div className="section-center">
          <h2 id="precos-title" className="section-title">Preços</h2>
          <p className="section-sub">Um pagamento por evento, sem mensalidade.</p>
        </div>
        <div className="pricing-layout">
          <div className="pricing-card" style={cardStyle}>
            <h3 style={nameStyle}>Grátis</h3>
            <PlanPrice audience={`Até ${FREE_GUEST_LIMIT} pessoas`} price="0" />
            <Features items={[...FREE_FEATURES, kept(null)]} />
            <div style={buttonRow}>
              <ChoosePlanLink plan={null} className="btn btn-ghost">Começar grátis</ChoosePlanLink>
            </div>
          </div>
          <div className="pricing-paid">
            <div className="pricing-paid-head">
              <h3 style={nameStyle}>Planos pagos: a Vitana envia por vocês</h3>
              <Features className="pricing-shared" items={[...shared, kept(plans[0].id)]} />
            </div>
            <ul className="pricing-grid" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {inGrid.map((p) => <PlanCard key={p.id} plan={p} shared={shared} sales={sales} />)}
            </ul>
          </div>
        </div>
        {quoted.length > 0 && (
          <ul className="pricing-quoted" style={{ listStyle: "none", margin: "1.5rem 0 0", padding: 0, display: "grid", gap: "1rem" }}>
            {quoted.map((p) => <PlanCard key={p.id} plan={p} shared={shared} sales={sales} />)}
          </ul>
        )}
        <p style={{ textAlign: "center", fontSize: "1rem", maxWidth: "60ch", margin: "2rem auto 0", textWrap: "pretty" }}>
          <strong>Contamos pessoas, não convites:</strong> uma família de 4 conta como 4.
        </p>
        <div className="pay-steps">
          <h3 id="pagar-title" style={nameStyle}>Como se paga</h3>
          <ol aria-labelledby="pagar-title" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {PAY_STEPS.map(([title, text], i) => (
              <li key={title}>
                <span className="step-num" aria-hidden="true">{i + 1}</span>
                <div style={{ minWidth: 0 }}>
                  <strong>{title}</strong>
                  <p className="pricing-muted" style={{ margin: "0.15rem 0 0", fontSize: "0.95rem", lineHeight: 1.5, textWrap: "pretty" }}>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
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
