import { Check } from "lucide-react";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { salesWhatsAppNumber, type SalesContact } from "@/lib/instance-mode";
import { formatPlanPrice, type PlanInfo } from "@/lib/plans";

/**
 * The landing page's prices, on the shared app only: the plans /admin
 * marks to show (src/lib/public-plans.ts), in its order. One payment per
 * event, no subscription. Nothing when there are none, so the brand-only
 * site (no database) and a shared app without plans show no section.
 * A plan priced "from" (12 000+) has no price to pay yet, so its card asks us
 * for one on WhatsApp; under the cards, our number for any other question.
 */
export default function PricingSection({ plans, sales }: { plans: PlanInfo[]; sales?: SalesContact }) {
  if (plans.length === 0) return null;
  const contact = (message: string) => (sales ? salesWhatsAppNumber(sales, message) : null);
  const question = contact("Olá! Tenho uma dúvida sobre os preços do Vitana.rsvp.");
  return (
    <section id="precos" className="section" aria-labelledby="precos-title">
      <div className="section-inner">
        <div className="section-center">
          <h2 id="precos-title" className="section-title">Preços</h2>
          <p className="section-sub">Um pagamento por evento, conforme o número de convidados. Sem mensalidade.</p>
        </div>
        <ul className="pricing-grid" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 225px), 1fr))" }}>
          {plans.map((p) => {
            const quote = p.priceFrom ? contact(`Olá! Gostaria de um orçamento para o plano ${p.name}.`) : null;
            return (
            <li
              key={p.id}
              className={p.highlighted ? "pricing-card pricing-card-hi" : "pricing-card"}
              style={{ display: "flex", flexDirection: "column", gap: "0.6rem", padding: "1.5rem", borderRadius: "20px", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", minWidth: 0 }}
            >
              {p.highlighted && <span className="pricing-tag" style={{ alignSelf: "flex-start", fontSize: "0.75rem", fontWeight: 700, padding: "0.15rem 0.6rem", borderRadius: 999 }}>O mais escolhido</span>}
              <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.15, margin: 0 }}>{p.name}</h3>
              {p.audience && <p className="pricing-muted" style={{ margin: 0, fontSize: "0.9rem" }}>{p.audience}</p>}
              <p style={{ margin: "0.25rem 0", fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, lineHeight: 1 }}>
                {formatPlanPrice(p)} <span style={{ fontFamily: "var(--font)", fontSize: "0.9rem", fontWeight: 600 }}>MZN</span>
              </p>
              {p.features.length > 0 && (
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.45rem", fontSize: "0.92rem" }}>
                  {p.features.map((f) => (
                    <li key={f} style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                      <Check size={16} aria-hidden="true" className="pricing-check" style={{ flexShrink: 0, marginTop: "0.2rem" }} />
                      <span className="pricing-muted" style={{ minWidth: 0 }}>{f}</span>
                    </li>
                  ))}
                </ul>
              )}
              {quote && (
                <div style={{ marginTop: "auto", paddingTop: "1rem" }}>
                  <SalesContactLink href={quote.href} placement="pricing" className="btn btn-ghost" style={{ width: "100%" }}>Pedir orçamento</SalesContactLink>
                </div>
              )}
            </li>
            );
          })}
        </ul>
        <p className="pricing-muted" style={{ textAlign: "center", fontSize: "0.85rem", marginTop: "1.5rem" }}>
          Pagamento por M-Pesa, e-Mola ou transferência. Podem montar o convite antes de pagar; publicam-no e enviam as mensagens assim que o plano estiver ativo.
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
