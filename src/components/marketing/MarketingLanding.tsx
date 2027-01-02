import ContinueInvitation from "@/components/onboarding/ContinueInvitation";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import FAQSection from "@/components/marketing/FAQSection";
import CustomerQuote, { BIRTHDAY_QUOTE } from "@/components/marketing/CustomerQuote";
import PricingSection from "@/components/marketing/PricingSection";
import { FREE_GUEST_LIMIT, type PlanInfo } from "@/lib/plans";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import type { SalesContact, SalesWhatsAppNumber } from "@/lib/instance-mode";
import { VITANA_INSTAGRAM_URL } from "@/lib/site-url";
import BrandNav, { contactLabel } from "@/components/marketing/BrandNav";
import PageProgress from "@/components/marketing/PageProgress";
import StickyContactBar from "@/components/marketing/StickyContactBar";
import HeroWhatsAppMessage from "@/components/marketing/HeroWhatsAppMessage";
import FeatureJourney from "@/components/marketing/FeatureJourney";
import ModelShowcase from "@/components/marketing/ModelShowcase";
import type { SalesContactPlacement } from "@/lib/posthog-client";

/**
 * Vitana is one shared app (docs/SHARED-APP.md): every customer has an
 * account on vitana.rsvp/{handle}, guests' messages go from the Vitana
 * WhatsApp number, and all customers share one database. Only how an account
 * starts differs: created by the customer on `platform` (`selfService`), or
 * by us (/admin › Criar cliente) after they talk to us. `host` is this site's
 * own, for the example addresses; `priced`, whether the page shows the plans.
 */
function landingCopy(selfService: boolean, host: string, priced: boolean) {
  const address = `${host}/ana-e-joao`;

  // The answer on guests' data must say what the terms do (src/app/terms/page.tsx, section 9).
  const faqs = [
    // First, so it's the open one: the prices just above already say what's free.
    {
      q: "Os convidados precisam de criar conta?",
      a: `Não. Cada convidado recebe um link pessoal (por exemplo, ${address}/sabado/maria-silva-kqwzrtpa) e abre o convite diretamente no telemóvel, sem registo, aplicação ou palavra-passe. O código no fim do link impede que alguém abra o convite de outra pessoa só por saber o nome dela.`,
    },
    // The free plan as src/lib/plan-limits.ts and the terms (section 3) have it.
    ...(priced ? [{
      q: "É mesmo grátis?",
      a: `Sim, até ${FREE_GUEST_LIMIT} pessoas, com um convite publicado de cada vez. Os convidados abrem o convite e confirmam a presença como nos outros planos. A diferença é que são vocês a enviar cada convite, do vosso próprio WhatsApp, e a acompanhar as confirmações no painel. Com um plano pago, a Vitana envia os convites, os lembretes e os agradecimentos por vocês, e têm também as mesas e o PDF de recordação.`,
    }, {
      q: "O limite conta pessoas ou convites?",
      a: "Pessoas. Um convite para uma família de 4 conta como 4. Contam todas as que estão na lista, também as que recusaram, até as retirarem.",
    }] : []),
    {
      q: "Ficam com uma parte das prendas?",
      a: "Não. Quem quiser oferecer dinheiro envia-o direto para as vossas contas M-Pesa, e-Mola ou mKesh, que mostram no convite. O dinheiro nunca passa pela Vitana e não cobramos percentagem. Quem envia paga só a taxa normal do seu operador, se houver.",
    },
    {
      q: "Também fazem convites de aniversário?",
      a: "Sim. O convite de aniversário tem modelos e textos próprios: o nome e a idade de quem faz anos, quem convida (os pais, o próprio ou o cônjuge) e o parentesco. As mensagens por WhatsApp dizem, por exemplo, «Ana e João têm o prazer de o(a) convidar para o 1.º aniversário do seu filho Kelvin». Confirmação de presença, mesas e mural funcionam como no casamento.",
    },
    {
      q: "O casamento tem mais do que um dia. Funciona?",
      a: `Sim. Cada dia (por exemplo, «Lobolo», «Sábado» e «Domingo») tem o seu convite, com o seu programa, modelo e lista de convidados.${priced ? " Cada plano inclui um dia, e cada dia a mais custa metade." : ""}`,
    },
    {
      q: "Quem tem acesso aos dados dos convidados?",
      a: "Os dados dos vossos convidados ficam na vossa conta e só vocês os veem no vosso painel. A equipa da Vitana só o abre para vos ajudar ou para manter o serviço a funcionar. Não vendemos os dados nem os usamos para publicidade, e só os partilhamos com os serviços de que o convite precisa: o WhatsApp (Meta), que entrega as mensagens, e o alojamento e armazenamento.",
    },
    {
      q: "Funciona em qualquer parte de Moçambique?",
      a: "Sim: em Maputo, na Beira, em Nampula ou em qualquer outro lugar. O convite abre no navegador do telemóvel, sem aplicação, e quem quiser oferecer dinheiro encontra lá as vossas contas M-Pesa, e-Mola ou mKesh.",
    },
  ];

  // How to start, in three short lines beside the closing section's button.
  // None with neither an account nor a contact: that page only shows the models.
  const steps = selfService
    ? ["Escrevam os nomes e a data", "Escolham o modelo e vejam o convite", "Criem a conta para o guardar e enviar"]
    : ["Falem connosco e criamos a vossa conta", "Escolham o modelo", "Personalizem e enviem pelo WhatsApp"];

  return { faqs, steps };
}

/**
 * The brand site's landing page (vitana.rsvp, INSTANCE_MODE=marketing) —
 * written for couples considering Vitana. Its CTAs open a conversation with
 * us (SALES_WHATSAPP/SALES_EMAIL) rather than a login: there is no owner
 * account on the brand site. See src/app/page.tsx.
 */
/**
 * `selfService`: the shared app (INSTANCE_MODE=platform), where visitors
 * create their own account: "Criar convite" and "Entrar" instead of only
 * asking us.
 */
/**
 * The page's one filled action, the same in the hero and the closing
 * section: make the invitation, the account last (platform), talk to us (marketing), or, on a
 * brand site with no SALES_WHATSAPP/SALES_EMAIL set, see the models, so the
 * page is never left without a primary action.
 */
function PrimaryAction({ contactUrl, selfService, placement }: { contactUrl: string | null; selfService: boolean; placement: SalesContactPlacement }) {
  const style = { fontSize: "1.05rem", padding: "1rem 2rem", color: "white" };
  if (selfService) {
    return <Link href="/criar-convite" className="btn btn-primary" style={style}>Criar o meu convite <ArrowRight size={18} /></Link>;
  }
  if (contactUrl) {
    return <SalesContactLink href={contactUrl} placement={placement} className="btn btn-primary" style={style}>{contactLabel(contactUrl)} <ArrowRight size={18} /></SalesContactLink>;
  }
  return <Link href="/demos" className="btn btn-primary" style={style}>Ver os modelos <ArrowRight size={18} /></Link>;
}

export default function MarketingLanding({ siteUrl, contactUrl, whatsapp = null, sales, selfService = false, plans = [] }: {
  siteUrl: string;
  contactUrl: string | null;
  /** Our WhatsApp number, written out in the footer. */
  whatsapp?: SalesWhatsAppNumber | null;
  /** Our contact, for questions about the prices. */
  sales?: SalesContact;
  selfService?: boolean;
  /** The shared app's public plans (src/lib/public-plans.ts); none on the brand-only site. */
  plans?: PlanInfo[];
}) {
  // With neither an account to create nor a contact to reach, "Ver os modelos"
  // is already the primary action: no second link to the same page.
  const showExamplesLink = selfService || Boolean(contactUrl);
  const priced = plans.length > 0;
  const { faqs, steps } = landingCopy(selfService, new URL(siteUrl).host, priced);
  const examplesLink = (
    <Link href="/demos" className="btn btn-ghost" style={{ fontSize: "1rem", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
      Ver exemplos <ArrowRight size={16} />
    </Link>
  );
  return (
    <>
      {/* Scopes the landing page's own look in globals.css (html:has(.mkt-root)):
          a solid accent, no gradients, blobs, tilts or scroll reveals. */}
      <span className="mkt-root" hidden />
      <PageProgress page="landing" />

      <BrandNav contactUrl={contactUrl} selfService={selfService} pricesHref={priced ? "#precos" : undefined} />

      <main>
      {/* HERO */}
      <section className="hero-section" style={{ minHeight: "min(100vh, 860px)", display: "flex", alignItems: "center", justifyContent: "center", gap: "5rem", padding: "8rem 2rem 5rem", maxWidth: "calc(1200px + 4rem)", margin: "0 auto" }}>
        {/* Left */}
        <div className="anim-up hero-left" style={{ flex: 1, maxWidth: 560 }}>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2.4rem,4.2vw,3.5rem)", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", marginBottom: "1.5rem" }}>
            O convite chega pelo WhatsApp.{" "}
            <span className="hero-accent" style={{ display: "block" }}>A resposta, num toque.</span>
          </h1>
          <p style={{ fontSize: "1.125rem", lineHeight: 1.75, maxWidth: "62ch", color: "hsl(var(--fg2))", marginBottom: "2.5rem" }}>
            Convites digitais de casamento e de aniversário, feitos em Moçambique. Sem gráfica e sem andar de casa em casa a entregar convites.{priced ? "" : " Cada convidado recebe o seu link pessoal, para abrir o convite, confirmar a presença, ver a mesa e deixar uma mensagem."}
            {priced && <>{" "}<a href="#precos" className="hero-price-link">Grátis até {FREE_GUEST_LIMIT} pessoas</a>, enviado por vocês no WhatsApp.</>}
          </p>
          <div className="hero-cta-row landing-cta-row" style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2.5rem", flexWrap: "wrap" }}>
            <PrimaryAction contactUrl={contactUrl} selfService={selfService} placement="hero" />
            {showExamplesLink && examplesLink}
            {selfService && <ContinueInvitation />}
          </div>
        </div>

        {/* Right: the invitation as a guest receives it on WhatsApp */}
        <div className="anim-up anim-up-d2 hero-right" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1.25rem", alignItems: "center", justifyContent: "center" }}>
          {/* Above it, so it's read first. The message is the one Vitana sends: the free plan's goes from their own WhatsApp, without its buttons. */}
          {priced && (
            <p className="hero-plan-note" style={{ margin: 0, width: "100%", maxWidth: 380, fontSize: "0.95rem", lineHeight: 1.6, color: "hsl(var(--fg2))" }}>
              Nos planos pagos, a Vitana envia por vocês esta mensagem, com os botões para responder.
            </p>
          )}
          <HeroWhatsAppMessage />
        </div>
      </section>

      <ModelShowcase />

      <CustomerQuote />
      <CustomerQuote quote={BIRTHDAY_QUOTE} />

      {/* FEATURES */}
      <section className="section" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <div className="section-center">
            <h2 className="section-title">Tudo o que o vosso convite inclui</h2>
            <p className="section-sub">Para o casamento ou para o aniversário, tudo a partir do vosso painel.{priced ? " O que só vem com um plano pago está assinalado." : ""}</p>
          </div>
          <FeatureJourney priced={priced} />
        </div>
      </section>

      {/* PRICES (shared app only) */}
      <PricingSection plans={plans} sales={sales} />

      {/* FAQ */}
      <section className="section" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <div className="section-center">
            <h2 className="section-title">Tudo o que precisam de saber</h2>
          </div>
          <FAQSection faqs={faqs} />
        </div>
      </section>

      {/* CLOSING CTA */}
      <section className="section">
        <div className="section-inner" style={{ maxWidth: 720, textAlign: "center" }}>
          <h2 className="section-title">Prontos para o vosso convite?</h2>
          {selfService || contactUrl ? (
            <ol className="closing-steps">
              {steps.map((step, i) => (
                <li key={step}><span className="step-num" aria-hidden="true">{i + 1}</span>{step}</li>
              ))}
            </ol>
          ) : (
            <p className="section-sub" style={{ marginBottom: "2rem" }}>
              Vejam os exemplos e escolham o modelo de que mais gostam. Cada um abre como um convite real.
            </p>
          )}
          <div className="landing-cta-row" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
            <PrimaryAction contactUrl={contactUrl} selfService={selfService} placement="closing" />
            {showExamplesLink && examplesLink}
          </div>
        </div>
      </section>

      </main>

      {/* JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                name: "Vitana.rsvp",
                url: siteUrl,
                logo: `${siteUrl}/opengraph-image`,
              },
              {
                "@type": "SoftwareApplication",
                name: "Vitana.rsvp",
                applicationCategory: "LifestyleApplication",
                operatingSystem: "Web",
                inLanguage: "pt-MZ",
                areaServed: { "@type": "Country", name: "Moçambique" },
                description:
                  "Convites digitais de casamento e de aniversário, com link pessoal por convidado, confirmação de presença, mapa de mesas, mural de mensagens, lista de presentes e envio do convite por WhatsApp.",
              },
              {
                "@type": "FAQPage",
                mainEntity: faqs.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              },
            ],
          }),
        }}
      />

      {selfService
        ? <StickyContactBar href="/criar-convite" internal>Criar o meu convite</StickyContactBar>
        : contactUrl && <StickyContactBar href={contactUrl}>{contactLabel(contactUrl)}</StickyContactBar>}

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-inner">
          <Link href="/" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap", justifyContent: "center", marginTop: "1rem" }}>
            <Link href="/terms" style={{ display: "inline-block", padding: "0.85rem 0", fontSize: "0.82rem", color: "hsl(var(--fg2))", textDecoration: "underline", textUnderlineOffset: "3px" }}>
              Termos e Condições
            </Link>
            {whatsapp && (
              <p className="footer-copy" style={{ margin: 0 }}>
                WhatsApp: <SalesContactLink href={whatsapp.href} placement="footer" style={{ display: "inline-block", whiteSpace: "nowrap", padding: "0.85rem 0", color: "inherit", textDecoration: "underline", textUnderlineOffset: "3px" }}>{whatsapp.label}</SalesContactLink>
              </p>
            )}
            <p className="footer-copy" style={{ margin: 0 }}>
              Instagram: <a href={VITANA_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", whiteSpace: "nowrap", padding: "0.85rem 0", color: "inherit", textDecoration: "underline", textUnderlineOffset: "3px" }}>@vitana.rsvp</a>
            </p>
            <p className="footer-copy" style={{ margin: 0 }}>© {new Date().getFullYear()} Vitana.rsvp · Feito com <Heart size={12} fill="currentColor" role="img" aria-label="amor" style={{ display: "inline", verticalAlign: "-1px" }} /> em Moçambique</p>
          </div>
        </div>
      </footer>
    </>
  );
}
