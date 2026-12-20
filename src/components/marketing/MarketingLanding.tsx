import Link from "next/link";
import Image from "next/image";
import { Heart, Sparkles, Users, Send, ArrowRight, MessageCircle, Gift, MessagesSquare, Layout, Image as ImageIcon } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import FAQSection from "@/components/marketing/FAQSection";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import StickyContactBar from "@/components/marketing/StickyContactBar";
import type { SalesContactPlacement } from "@/lib/posthog-client";

const faqs = [
  {
    q: "O que é o Vitana.rsvp?",
    a: "Convites digitais de casamento e de aniversário, com painel de gestão. Cada cliente recebe a sua própria instalação privada, no seu próprio endereço (por exemplo, ana-e-joao.vitana.rsvp), com um painel para gerir convidados, mesas, programa, presentes e mensagens.",
  },
  {
    q: "Como começamos?",
    a: "Vejam os exemplos, escolham o modelo de que mais gostam e falem connosco. Preparamos a vossa instalação já com esse modelo e entregamos o acesso ao painel — a partir daí, podem personalizar tudo: textos, fotografias, cores, programa e convidados.",
  },
  {
    q: "Os convidados precisam de criar conta?",
    a: "Não. Cada convidado recebe um link pessoal (por exemplo, ana-e-joao.vitana.rsvp/sabado/maria-silva-kqwzrtpa) e abre o convite diretamente no telemóvel, sem registo, aplicação ou palavra-passe. O código no fim do link impede que alguém abra o convite de outra pessoa só por saber o nome dela.",
  },
  {
    q: "Como é que os convidados recebem o convite?",
    a: "Por WhatsApp, a partir do vosso próprio número — um a um ou em massa a partir do painel, com o link pessoal e, se quiserem, o convite em imagem com o nome do convidado. Quem confirma a presença recebe de volta um cartão de confirmação personalizado.",
  },
  {
    q: "Também fazem convites de aniversário?",
    a: "Sim. O convite de aniversário tem modelos e textos próprios: o nome e a idade de quem faz anos, quem convida (os pais, o próprio ou o cônjuge) e o parentesco. As mensagens por WhatsApp dizem, por exemplo, «Luísa e Benjamim têm o prazer de o(a) convidar para o 1.º aniversário do seu filho Elon». Confirmação de presença, mesas e mural funcionam como no casamento.",
  },
  {
    q: "O casamento tem mais do que um dia. Funciona?",
    a: "Sim. Podem criar vários convites na mesma instalação (por exemplo, \"Sábado\" e \"Domingo\"), cada um com o seu programa, modelo e lista de convidados.",
  },
  {
    q: "Quem tem acesso aos dados dos convidados?",
    a: "Apenas vocês, através do vosso painel privado. Cada instalação tem a sua própria base de dados, separada das outras, e os dados não são partilhados com terceiros nem usados para publicidade.",
  },
  {
    q: "Funciona em qualquer parte de Moçambique?",
    a: "Sim — em Maputo, na Beira, em Nampula ou em qualquer outro lugar. O convite abre no navegador do telemóvel, sem aplicação, e, no casamento, os presentes em dinheiro chegam por M-Pesa, e-Mola ou mKesh.",
  },
];

const features = [
  { icon: Sparkles, title: "Modelos, Efeitos & Música", desc: "Modelos para casamentos e aniversários, adaptados ao telemóvel, com música de fundo, pétalas ou confetes, selo de cera e contagem decrescente." },
  { icon: Users, title: "Gestão de Convidados", desc: "Importação da lista via Excel/CSV, acompanhamento de confirmações e organização por grupos e famílias." },
  { icon: Layout, title: "Mapa de Mesas Interativo", desc: "Capacidade configurável por mesa e, quando decidirem revelar, cada convidado vê a sua mesa no próprio convite." },
  { icon: Gift, title: "Lista de Presentes Local", desc: "No casamento: presentes em dinheiro via M-Pesa, e-Mola ou mKesh, ou itens específicos que os convidados podem reservar." },
  { icon: MessageCircle, title: "WhatsApp do Vosso Número", desc: "Envio um a um ou em massa a partir do vosso próprio número, com modelos de mensagem e registo de quem já foi contactado." },
  { icon: ImageIcon, title: "Convite em Imagem", desc: "O convite como imagem personalizada para cada convidado e um cartão de confirmação enviado a quem confirma — também para imprimir." },
  { icon: Send, title: "Link Pessoal por Convidado", desc: "Cada convidado recebe o seu próprio link, com o nome dele e um código que impede que outros o abram." },
  { icon: MessagesSquare, title: "Mural de Felicitações", desc: "Os convidados deixam mensagens aos noivos ou a quem faz anos, e podem ser aprovadas por vocês antes de serem publicadas." },
];

const steps = [
  { title: "Escolham um modelo", desc: "Vejam os exemplos e escolham o design de que mais gostam — cada um abre como um convite real." },
  { title: "Preparamos a vossa instalação", desc: "Criamos o vosso endereço privado (ex: ana-e-joao.vitana.rsvp), já com o modelo escolhido, e entregamos o acesso ao painel." },
  { title: "Personalizem e enviem", desc: "Ajustem textos, fotografias e programa, importem os convidados e enviem a cada um o seu link pessoal por WhatsApp, do vosso número." },
];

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
/** What the contact button says: where it goes, as a verb and an object. */
function contactLabel(contactUrl: string): string {
  return contactUrl.startsWith("mailto:") ? "Enviar-nos um email" : "Falar no WhatsApp";
}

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

      {/* NAV */}
      <nav className={selfService ? "nav nav-self" : "nav"}>
        {selfService && (
          // Room for "Entrar" and "Criar convite" on a narrow phone: the heart alone stands for the brand.
          <style dangerouslySetInnerHTML={{ __html: "@media (max-width: 440px) { .nav-self .brand-name { display: none; } }" }} />
        )}
        <div className="nav-inner">
          <Link href="/" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <div className="nav-actions">
            <ThemeToggle />
            {selfService ? (
              <>
                <div className="nav-divider" />
                <Link href="/login" style={{ fontSize: "0.9rem", fontWeight: 600, color: "hsl(var(--fg2))", textDecoration: "none" }}>Entrar</Link>
                <Link href="/criar-conta" className="nav-cta">Criar convite</Link>
              </>
            ) : contactUrl && (
              <>
                <div className="nav-divider" />
                <SalesContactLink href={contactUrl} placement="nav" className="nav-cta">
                  Falar connosco
                </SalesContactLink>
              </>
            )}
          </div>
        </div>
      </nav>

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

        {/* Right — floating invite card */}
        <div className="anim-up anim-up-d2 hero-right" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          {/* A birthday card peeking from behind the wedding one: both kinds at a glance (desktop only, like the whole column). */}
          <style dangerouslySetInnerHTML={{ __html: "@media (max-width: 1240px) { .hero-bday-card { display: none; } }" }} />
          <div aria-hidden="true" className="hero-bday-card" style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-160%, -54%)", width: 210, padding: "1.5rem 1.25rem", borderRadius: "1.25rem", background: "#F6F9FD", border: "1px solid #2F64A033", boxShadow: "0 24px 48px -24px rgba(47,100,160,0.35)", textAlign: "center", zIndex: 0 }}>
            <div style={{ fontSize: "1.6rem", marginBottom: "0.35rem" }}>🎂</div>
            <div style={{ fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "#556375" }}>Convidamos para o aniversário da</div>
            <div style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, color: "#2F64A0", margin: "0.35rem 0 0.15rem" }}>Ayla</div>
            <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#8A5D00" }}>Faz 1 ano</div>
          </div>
          <Link href="/demos" className="inv-preview" style={{ display: "block", textDecoration: "none", color: "inherit", cursor: "pointer", position: "relative", zIndex: 1 }}>
            <div className="inv-photos">
              <div className="inv-photo inv-photo-1">
                <Image src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&q=80&w=400" alt="Buquê de casamento" fill sizes="88px" style={{ objectFit: "cover" }} />
              </div>
              <div className="inv-heart"><Heart fill="hsl(var(--p))" color="hsl(var(--p))" size={20} /></div>
              <div className="inv-photo inv-photo-2">
                <Image src="https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&q=80&w=400" alt="Casal no dia do casamento" fill sizes="88px" style={{ objectFit: "cover" }} />
              </div>
            </div>
            <div className="inv-body">
              <p className="inv-eyebrow">Convidam-vos para o</p>
              <p className="inv-title">Casamento</p>
              <p style={{ fontSize: "0.75rem", fontStyle: "italic", color: "rgba(255,255,255,0.7)", margin: "0.25rem 0 0.75rem" }}>dos seus filhos</p>
              <div className="inv-names">Sheila &amp; Nélson</div>
              <div className="inv-date">19 de Dezembro, 2026 · Maputo</div>
              <span className="inv-btn">Confirmar Presença</span>
            </div>
          </Link>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <div className="section-center">
            <h2 className="section-title">Tudo o que o vosso convite inclui</h2>
            <p className="section-sub">Para o casamento ou para o aniversário: a vossa própria instalação, com tudo incluído e preparada por nós.</p>
          </div>
          <div className="feat-grid">
            {features.map((f, i) => (
              <div key={i} className="feat-card">
                <h3 className="feat-title"><f.icon size={20} aria-hidden="true" className="feat-title-icon" />{f.title}</h3>
                <p className="feat-desc">{f.desc}</p>
              </div>
            ))}
          </div>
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
                ? "Escolham o modelo e falem connosco — preparamos tudo para que só tenham de enviar os convites."
                : "Vejam os exemplos e escolham o modelo de que mais gostam — cada um abre como um convite real."}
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
                description:
                  "Convites digitais de casamento e de aniversário, com uma instalação privada por cliente, link pessoal por convidado, RSVP, mapa de mesas, mural de mensagens, lista de presentes via M-Pesa/e-Mola/mKesh e envio do convite por WhatsApp.",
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
