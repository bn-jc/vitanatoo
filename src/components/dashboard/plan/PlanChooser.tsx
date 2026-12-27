"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Loader2, Tag } from "lucide-react";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { usePlanPage } from "@/hooks/usePlanPage";
import { buildSalesContactUrl } from "@/lib/instance-mode";
import { useInstance } from "@/lib/InstanceContext";
import { paymentMethodName, type PlanOffer, type PlanPaymentInfo } from "@/lib/plan-payment-info";
import { formatMeticais, formatPlanPrice, planLimitsLine } from "@/lib/plans";

const muted = { margin: 0, color: "hsl(var(--fg2))", fontSize: "0.92rem", lineHeight: 1.5, textWrap: "pretty" } as const;
const linkStyle = { color: "hsl(var(--p))", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "3px" } as const;
const card = { padding: "1.25rem", borderRadius: "1rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", minWidth: 0 } as const;
const button = { width: "auto", minHeight: 44 } as const;

type Tone = "ok" | "warn" | "p";

function Notice({ tone, title, children, role = "status" }: { tone: Tone; title: string; children?: ReactNode; role?: "status" | "alert" }) {
  return (
    <div role={role} style={{ ...card, borderColor: `hsl(var(--${tone}) / 0.4)`, background: `hsl(var(--${tone}) / 0.07)`, display: "grid", gap: "0.5rem", justifyItems: "start" }}>
      <strong style={{ fontSize: "1.05rem" }}>{title}</strong>
      {children}
    </div>
  );
}

/** Paid, but no plan came of it (another amount, or they had a plan by then): ours to sort out. */
function HeldNotice({ contact }: { contact: ReactNode }) {
  return (
    <Notice tone="warn" title="Recebemos o seu pagamento, mas falta acertar o plano.">
      <p style={muted}>O plano não ficou ativo sozinho. Não volte a pagar: {contact} e tratamos disso.</p>
    </Notice>
  );
}

/** What became of the payment the customer is back from. */
function PaymentResult({ payment, waiting, contact }: { payment: PlanPaymentInfo | null; waiting: boolean; contact: ReactNode }) {
  if (waiting) {
    return (
      <Notice tone="p" title="A confirmar o pagamento…">
        <p style={{ ...muted, display: "flex", alignItems: "center", gap: "0.5rem" }}><Loader2 className="spin" size={16} aria-hidden /> Costuma demorar alguns segundos.</p>
      </Notice>
    );
  }
  if (payment?.status === "PAID" && payment.grantedAt) {
    return (
      <Notice tone="ok" title="Pagamento recebido. O seu plano está ativo.">
        <p style={muted}>{payment.planName}, {formatMeticais(payment.amount)} MZN. Já pode publicar o convite e enviar as mensagens aos convidados.</p>
        <Link href="/dashboard" className="btn btn-primary btn-sm" style={button}>Ir para os meus convites</Link>
      </Notice>
    );
  }
  if (payment?.status === "PAID" || payment?.status === "REVIEW") {
    return (
      <HeldNotice contact={contact} />
    );
  }
  if (payment?.status === "REFUNDED" || payment?.status === "CHARGEBACK") {
    return <Notice tone="warn" title="Este pagamento foi devolvido."><p style={muted}>Se tiver dúvidas, {contact}.</p></Notice>;
  }
  return (
    <Notice tone="warn" title="Ainda não temos a confirmação do pagamento.">
      <p style={muted}>Se já pagou, não volte a pagar: o plano fica ativo assim que a confirmação chegar. Se demorar, {contact}.</p>
    </Notice>
  );
}

function Offer({ offer: p, canPay, paying, onPay, quoteUrl }: {
  offer: PlanOffer;
  canPay: boolean;
  /** The plan whose payment page is being opened, if any. */
  paying: string | null;
  onPay: () => void;
  quoteUrl: string | null;
}) {
  return (
    <li style={{ ...card, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.25rem 1rem", flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700 }}>{p.name}</h2>
        <span style={{ fontWeight: 700, fontSize: "1.1rem" }}>{formatPlanPrice(p)} MZN</span>
      </div>
      {p.audience && <p style={muted}>{p.audience}</p>}
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.35rem" }}>
        {p.features.map((f) => (
          <li key={f} style={{ ...muted, display: "flex", gap: "0.5rem" }}>
            <Check size={16} aria-hidden style={{ flexShrink: 0, marginTop: "0.2rem", color: "hsl(var(--p))" }} /> <span style={{ minWidth: 0 }}>{f}</span>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: "auto" }}>
        {p.problem ? (
          <p style={{ ...muted, color: "hsl(var(--warn))", fontWeight: 500 }}>{p.problem}</p>
        ) : p.payable ? (
          <button type="button" className="btn btn-primary" style={{ width: "100%", minHeight: 48 }} disabled={!canPay || paying !== null} onClick={onPay} aria-label={`Pagar ${formatPlanPrice(p)} MZN pelo plano ${p.name}`}>
            {paying === p.id ? "A abrir o pagamento…" : `Pagar ${formatPlanPrice(p)} MZN`}
          </button>
        ) : quoteUrl && (
          <SalesContactLink href={quoteUrl} placement="plan" className="btn btn-ghost" style={{ width: "100%", minHeight: 48 }}>
            {p.priceFrom ? "Pedir orçamento" : "Falar connosco"}
          </SalesContactLink>
        )}
      </div>
    </li>
  );
}

/** /dashboard/plano: the account's plan, or the ones it can pay for online, on Zenofy's page. */
export default function PlanChooser({ paymentId }: { paymentId: string | null }) {
  const { sales } = useInstance();
  const { page, error, payment, waiting, paying, pay } = usePlanPage(paymentId);
  const contactUrl = buildSalesContactUrl(sales, "Olá! Preciso de ajuda com o meu plano na Vitana.");
  const contact = contactUrl
    ? <SalesContactLink href={contactUrl} placement="plan" style={linkStyle}>fale connosco</SalesContactLink>
    : "fale connosco";
  const past = page?.payments.filter((p) => p.id !== paymentId) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <main style={{ maxWidth: 860, margin: "0 auto", padding: "1.25rem 1.25rem 4rem", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1.25rem" }}>
        <div>
          <Link href="/dashboard" className="btn btn-ghost btn-sm" style={button}><ArrowLeft size={15} aria-hidden /> Voltar</Link>
        </div>
        <header>
          <h1 style={{ margin: 0, fontFamily: "var(--serif)", fontWeight: 700, fontSize: "clamp(1.8rem, 6vw, 2.5rem)", lineHeight: 1.1 }}>
            {page?.plan ? "O seu plano" : "Escolha o seu plano"}
          </h1>
          {page && !page.plan && <p style={{ ...muted, marginTop: "0.5rem" }}>Um pagamento por evento, sem mensalidade. O plano fica ativo assim que o pagamento for confirmado.</p>}
        </header>

        {paymentId && <PaymentResult payment={payment} waiting={waiting} contact={contact} />}
        {page?.held && payment?.status !== "PAID" && payment?.status !== "REVIEW" && <HeldNotice contact={contact} />}
        {error && <p role="alert" style={{ margin: 0, color: "hsl(var(--error))", fontWeight: 500 }}>{error}</p>}
        {!page && !error && <p role="status" style={{ ...muted, display: "flex", alignItems: "center", gap: "0.5rem" }}><Loader2 className="spin" size={18} aria-hidden /> A carregar…</p>}

        {page?.plan && (
          <section style={{ ...card, display: "grid", gap: "0.5rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem" }}><Tag size={17} aria-hidden style={{ color: "hsl(var(--p))" }} /> {page.plan.name}</h2>
            <p style={muted}>{planLimitsLine(page.plan)}</p>
            <p style={muted}>Para mudar de plano, {contact}.</p>
          </section>
        )}

        {page && !page.plan && (
          <>
            {page.needsDetails && (
              <Notice tone="warn" title="Falta completar a sua conta" role="alert">
                <p style={muted}>Para pagar, precisamos do seu nome e apelido e do seu e-mail. <Link href="/dashboard/profile" style={linkStyle}>Completar na Conta</Link></p>
              </Notice>
            )}
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}>
              {page.offers.map((p) => (
                <Offer key={p.id} offer={p} canPay={!page.needsDetails && !page.held && !waiting} paying={paying} onPay={() => void pay(p.id)}
                  quoteUrl={buildSalesContactUrl(sales, `Olá! Gostaria de ativar o plano ${p.name}.`)} />
              ))}
            </ul>
            <p style={muted}>O pagamento é feito na página segura da Zenofy, que trata dos pagamentos por nós. Prefere pagar por transferência? {contactUrl ? <SalesContactLink href={contactUrl} placement="plan" style={linkStyle}>Fale connosco</SalesContactLink> : "Fale connosco"}.</p>
          </>
        )}

        {past.length > 0 && (
          <section>
            <h2 style={{ margin: "0 0 0.5rem", fontSize: "1rem", fontWeight: 700 }}>Pagamentos</h2>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.35rem" }}>
              {past.map((p) => <li key={p.id} style={muted}>{paymentLine(p)}</li>)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function paymentLine(p: PlanPaymentInfo): string {
  const status = p.status === "REFUNDED" || p.status === "CHARGEBACK" ? "devolvido" : p.status === "REVIEW" ? "por confirmar connosco" : null;
  const method = paymentMethodName(p.method);
  return [
    p.paidAt && new Date(p.paidAt).toLocaleDateString("pt-PT", { day: "numeric", month: "short", year: "numeric" }),
    p.planName, `${formatMeticais(p.amount)} MZN`, method, status,
  ].filter(Boolean).join(" · ");
}
