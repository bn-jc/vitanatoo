import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import FAQSection from "@/components/marketing/FAQSection";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import BrandNav, { contactLabel } from "@/components/marketing/BrandNav";
import StickyContactBar from "@/components/marketing/StickyContactBar";
import HeroWhatsAppMessage from "@/components/marketing/HeroWhatsAppMessage";
import FeatureJourney from "@/components/marketing/FeatureJourney";
import type { SalesContactPlacement } from "@/lib/posthog-client";

/**
 * What the page says depends on how customers get their invitation: on the
 * brand site (marketing) we set up each couple's own site, on its own address
 * and database, sending from their own WhatsApp number; on the shared app
 * (platform, `selfService`) they create an account here, on vitana.rsvp/{handle},
 * and messages go from the Vitana number (docs/SHARED-APP.md). `host` is this
 * site's own, for the example addresses.
 */
function landingCopy(selfService: boolean, host: string) {
  const address = selfService ? `${host}/ana-e-joao` : `ana-e-joao.${host}`;
  const fromNumber = selfService ? "pelo número do Vitana.rsvp" : "do vosso próprio número";

  const faqs = [
    {
      q: "O que é o Vitana.rsvp?",
      a: selfService
        ? `Convites digitais de casamento e de aniversário, com um painel para gerir os convidados, as mesas, o programa, os presentes e as mensagens. Cada cliente tem o seu endereço (por exemplo, ${address}).`
        : `Convites digitais de casamento e de aniversário, com um painel para os gerir. Cada cliente tem o seu próprio site, no seu endereço (por exemplo, ${address}), onde gere os convidados, as mesas, o programa, os presentes e as mensagens.`,
    },
    {
      q: "Como começamos?",
      a: selfService
        ? "Criem a conta com o vosso nome, o telemóvel e o endereço que querem. O código para entrar chega por WhatsApp, sem palavra-passe. Depois escolham o modelo e mudem o que quiserem: textos, fotografias, cores, programa e convidados."
        : "Vejam os exemplos, escolham o modelo de que mais gostam e falem connosco. Preparamos o vosso site já com esse modelo e entregamos-vos o acesso ao painel. A partir daí, podem mudar tudo: textos, fotografias, cores, programa e convidados.",
    },
    {
      q: "Os convidados precisam de criar conta?",
      a: `Não. Cada convidado recebe um link pessoal (por exemplo, ${address}/sabado/maria-silva-kqwzrtpa) e abre o convite diretamente no telemóvel, sem registo, aplicação ou palavra-passe. O código no fim do link impede que alguém abra o convite de outra pessoa só por saber o nome dela.`,
    },
    {
      q: "Como é que os convidados recebem o convite?",
      a: `Por WhatsApp, ${fromNumber}, enviado a partir do painel um a um ou a todos de uma vez. Leva o link pessoal e, se quiserem, o convite em imagem com o nome do convidado. Quem confirma a presença recebe de volta um cartão de confirmação personalizado.`,
    },
    {
      q: "Também fazem convites de aniversário?",
      a: "Sim. O convite de aniversário tem modelos e textos próprios: o nome e a idade de quem faz anos, quem convida (os pais, o próprio ou o cônjuge) e o parentesco. As mensagens por WhatsApp dizem, por exemplo, «Luísa e Benjamim têm o prazer de o(a) convidar para o 1.º aniversário do seu filho Elon». Confirmação de presença, mesas e mural funcionam como no casamento.",
    },
    {
      q: "O casamento tem mais do que um dia. Funciona?",
      a: "Sim. Podem criar vários convites no mesmo painel (por exemplo, «Sábado» e «Domingo»), cada um com o seu programa, modelo e lista de convidados.",
    },
    {
      q: "Quem tem acesso aos dados dos convidados?",
      a: selfService
        ? "Os dados dos vossos convidados ficam na vossa conta e só aparecem no vosso painel. Não são partilhados com terceiros nem usados para publicidade."
        : "Apenas vocês, através do vosso painel privado. Cada site tem a sua própria base de dados, separada da dos outros clientes, e os dados não são partilhados com terceiros nem usados para publicidade.",
    },
    {
      q: "Funciona em qualquer parte de Moçambique?",
      a: "Sim: em Maputo, na Beira, em Nampula ou em qualquer outro lugar. O convite abre no navegador do telemóvel, sem aplicação, e quem quiser oferecer dinheiro encontra lá as vossas contas M-Pesa, e-Mola ou mKesh.",
    },
  ];

  const steps = selfService
    ? [
        { title: "Criem a conta", desc: `Com o vosso nome, o telemóvel e o endereço que querem (por exemplo, ${address}). O código para entrar chega por WhatsApp.` },
        { title: "Escolham um modelo", desc: "Vejam os exemplos e escolham o de que mais gostam. Podem mudá-lo quando quiserem." },
        { title: "Personalizem e enviem", desc: "Ajustem textos, fotografias e programa, importem os convidados e enviem a cada um o seu link pessoal por WhatsApp, a partir do painel." },
      ]
    : [
        { title: "Escolham um modelo", desc: "Vejam os exemplos e escolham o de que mais gostam. Cada um abre como um convite real." },
        { title: "Preparamos o vosso site", desc: `Criamos o vosso endereço (por exemplo, ${address}), já com o modelo escolhido, e entregamos-vos o acesso ao painel.` },
        { title: "Personalizem e enviem", desc: "Ajustem textos, fotografias e programa, importem os convidados e enviem a cada um o seu link pessoal por WhatsApp, do vosso número." },
      ];

  return {
    faqs,
    steps,
    featuresSub: selfService
      ? "Para o casamento ou para o aniversário, tudo a partir do vosso painel."
      : "Para o casamento ou para o aniversário, num site só vosso, preparado por nós.",
    schemaDescription: selfService
      ? "Convites digitais de casamento e de aniversário, com link pessoal por convidado, confirmação de presença, mapa de mesas, mural de mensagens, lista de presentes e envio do convite por WhatsApp."
      : "Convites digitais de casamento e de aniversário, com um site próprio por cliente, link pessoal por convidado, confirmação de presença, mapa de mesas, mural de mensagens, lista de presentes e envio do convite por WhatsApp.",
  };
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
 * section: create an account (platform), talk to us (marketing), or, on a
 * brand site with no SALES_WHATSAPP/SALES_EMAIL set, see the models, so the
 * page is never left without a primary action.
 */
function PrimaryAction({ contactUrl, selfService, placement }: { contactUrl: string | null; selfService: boolean; placement: SalesContactPlacement }) {
  const style = { fontSize: "1.05rem", padding: "1rem 2rem", color: "white" };
  if (selfService) {
    return <Link href="/criar-conta" className="btn btn-primary" style={style}>Criar o meu convite <ArrowRight size={18} /></Link>;
  }
  if (contactUrl) {
    return <SalesContactLink href={contactUrl} placement={placement} className="btn btn-primary" style={style}>{contactLabel(contactUrl)} <ArrowRight size={18} /></SalesContactLink>;
  }
  return <Link href="/demos" className="btn btn-primary" style={style}>Ver os modelos <ArrowRight size={18} /></Link>;
}

export default function MarketingLanding({ siteUrl, contactUrl, selfService = false }: { siteUrl: string; contactUrl: string | null; selfService?: boolean }) {
  // With neither an account to create nor a contact to reach, "Ver os modelos"
  // is already the primary action: no second link to the same page.
  const showExamplesLink = selfService || Boolean(contactUrl);
  const { faqs, steps, featuresSub, schemaDescription } = landingCopy(selfService, new URL(siteUrl).host);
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

      <BrandNav contactUrl={contactUrl} selfService={selfService} />

      {/* HERO */}
      <section className="hero-section" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", gap: "5rem", padding: "8rem 2rem 5rem", maxWidth: "1200px", margin: "0 auto" }}>
        {/* Left */}
        <div className="anim-up hero-left" style={{ flex: 1, maxWidth: 560 }}>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2.8rem,5vw,4.2rem)", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", marginBottom: "1.5rem" }}>
            O convite digital{" "}
            <span className="hero-accent">do vosso dia</span>
          </h1>
          <p style={{ fontSize: "1.125rem", lineHeight: 1.75, color: "hsl(var(--fg2))", marginBottom: "2.5rem" }}>
            Convites digitais de casamento e de aniversário, feitos em Moçambique. Cada convidado recebe por WhatsApp o seu link pessoal, para confirmar a presença, ver a mesa e deixar uma mensagem.{selfService ? " Criem a conta em minutos." : ""}
          </p>
          <div className="hero-cta-row landing-cta-row" style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2.5rem", flexWrap: "wrap" }}>
            <PrimaryAction contactUrl={contactUrl} selfService={selfService} placement="hero" />
            {showExamplesLink && examplesLink}
          </div>
        </div>

        {/* Right: the invitation as a guest receives it on WhatsApp */}
        <div className="anim-up anim-up-d2 hero-right" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <HeroWhatsAppMessage sharedNumber={selfService} />
        </div>
      </section>

      {/* FEATURES */}
      <section className="section" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <div className="section-center">
            <h2 className="section-title">Tudo o que o vosso convite inclui</h2>
            <p className="section-sub">{featuresSub}</p>
          </div>
          <FeatureJourney sharedNumber={selfService} />
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section">
        <div className="section-inner">
          <div className="section-center">
            <h2 className="section-title">Do modelo ao convite em três passos</h2>
          </div>
          <ol className="feat-grid" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {steps.map((step, i) => (
              <li key={i} className="step-item">
                <span className="step-num" aria-hidden="true">{i + 1}</span>
                <h3 className="feat-title">{step.title}</h3>
                <p className="feat-desc">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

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
          <p className="section-sub" style={{ marginBottom: "2rem" }}>
            {selfService
              ? "Escolham o modelo e criem a conta em minutos."
              : contactUrl
                ? "Escolham o modelo e falem connosco. Preparamos tudo, para que só tenham de enviar os convites."
                : "Vejam os exemplos e escolham o modelo de que mais gostam. Cada um abre como um convite real."}
          </p>
          <div className="landing-cta-row" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
            <PrimaryAction contactUrl={contactUrl} selfService={selfService} placement="closing" />
            {showExamplesLink && examplesLink}
          </div>
        </div>
      </section>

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
                description: schemaDescription,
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

      {!selfService && contactUrl && <StickyContactBar href={contactUrl}>{contactLabel(contactUrl)}</StickyContactBar>}

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-inner">
          <Link href="/" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <div style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap", justifyContent: "center", marginTop: "1rem" }}>
            <Link href="/terms" style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", textDecoration: "underline" }}>
              Termos e Condições
            </Link>
            <p className="footer-copy" style={{ margin: 0 }}>© {new Date().getFullYear()} Vitana.rsvp · Feito com ❤ em Moçambique</p>
          </div>
        </div>
      </footer>
    </>
  );
}
