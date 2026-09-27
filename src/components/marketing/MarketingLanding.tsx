import Link from "next/link";
import Image from "next/image";
import { Heart, Sparkles, Users, Send, ArrowRight, MessageCircle, Volume2, Gift, ShieldCheck, Layout } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import FAQSection from "@/components/marketing/FAQSection";
import Reveal from "@/components/marketing/Reveal";
import SalesContactLink from "@/components/marketing/SalesContactLink";

const faqs = [
  {
    q: "O que é o Vitana.rsvp?",
    a: "Uma plataforma de convite de casamento digital. Cada casal recebe a sua própria instalação privada, no seu próprio endereço (por exemplo, ana-e-joao.vitana.rsvp), com um painel para gerir convidados, mesas, programa e presentes.",
  },
  {
    q: "Os convidados precisam de criar conta?",
    a: "Não. Cada convidado recebe um link pessoal (por exemplo, ana-e-joao.vitana.rsvp/sabado/maria-silva) e acede diretamente ao convite, sem registo, aplicação ou palavra-passe.",
  },
  {
    q: "Quem tem acesso aos dados dos convidados?",
    a: "Apenas o casal, através do seu painel privado. Cada casal tem a sua própria base de dados, separada da dos outros casais, e os dados não são partilhados com terceiros.",
  },
  {
    q: "Funciona para casamentos em qualquer parte de Moçambique?",
    a: "Sim — em Maputo, na Beira, em Nampula ou em qualquer outro lugar. O convite abre no navegador do telemóvel, sem aplicação, e os presentes em dinheiro chegam por M-Pesa, e-Mola ou mKesh.",
  },
  {
    q: "Como é que os convidados recebem o convite?",
    a: "Cada convidado tem o seu próprio link, que o casal envia por WhatsApp — um a um ou em massa a partir do painel. Ao abrir o link, o convidado vê o convite com o seu nome e confirma a presença ali mesmo.",
  },
  {
    q: "Como começamos?",
    a: "Escolham um dos exemplos e falem connosco. Preparamos a vossa instalação com o modelo escolhido e entregamos o acesso ao painel — a partir daí, podem personalizar tudo.",
  },
];

const features = [
  { icon: Sparkles, title: "Templates de Convite", desc: "Modelos artísticos e responsivos, adaptados a qualquer dispositivo." },
  { icon: Users, title: "Gestão de Convidados", desc: "Importação da lista de convidados via Excel/CSV, acompanhamento de confirmações e organização por grupos e famílias." },
  { icon: Layout, title: "Mapa de Mesas Interativo", desc: "Capacidade configurável por mesa, com pesquisa de assento para os convidados." },
  { icon: Gift, title: "Lista de Presentes Local", desc: "Presentes em dinheiro via M-Pesa, e-Mola ou mKesh, ou itens específicos que os convidados podem reservar." },
  { icon: ShieldCheck, title: "Moderação do Mural", desc: "Mensagens do Guestbook moderadas pelo casal antes de serem publicadas." },
  { icon: Volume2, title: "Efeitos & Banda Sonora", desc: "Música de fundo e efeitos visuais como pétalas a cair ou confetes." },
  { icon: MessageCircle, title: "Envio em Massa por WhatsApp", desc: "Contacto com os convidados pendentes em poucos cliques, com modelos de mensagem prontos e registo de quem já foi contactado." },
  { icon: Send, title: "Link Único por Convidado", desc: "Cada convidado recebe um link próprio e legível (ex: …/sabado/maria-silva), fácil de partilhar por WhatsApp." },
];

/**
 * The brand site's landing page (vitana.rsvp, INSTANCE_MODE=marketing) —
 * written for couples considering Vitana. Its CTAs open a conversation with
 * us (SALES_WHATSAPP/SALES_EMAIL) rather than a login: there is no owner
 * account on the brand site. See src/app/page.tsx.
 */
export default function MarketingLanding({ siteUrl, contactUrl }: { siteUrl: string; contactUrl: string | null }) {
  return (
    <>
      {/* Mesh background */}
      <div className="mesh-bg" />

      {/* NAV */}
      <nav className="nav">
        <div className="nav-inner">
          <Link href="/" className="brand">
            <div className="brand-icon"><Heart fill="white" color="white" size={18} /></div>
            <span className="brand-name">Vitana.rsvp</span>
          </Link>
          <div className="nav-actions">
            <ThemeToggle />
            {contactUrl && (
              <>
                <div className="nav-divider" />
                <SalesContactLink href={contactUrl} placement="nav" className="nav-cta">
                  Contacto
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
          <div className="badge-primary badge" style={{ marginBottom: "1.75rem" }}>
            <ShieldCheck size={12} /> Privado, só para o vosso casamento
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2.8rem,5vw,4.2rem)", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", marginBottom: "1.5rem" }}>
            O convite de casamento{" "}
            <span className="grad">do vosso dia</span>
          </h1>
          <p style={{ fontSize: "1.125rem", lineHeight: 1.75, color: "hsl(var(--fg2))", marginBottom: "2.5rem" }}>
            Um convite de casamento digital, feito em Moçambique, com link pessoal para cada convidado: confirmação de presença, mapa de mesas, lista de presentes via M-Pesa, e-Mola ou mKesh e envio por WhatsApp. Cada casal tem a sua própria instalação, privada e só vossa.
          </p>
          <div className="hero-cta-row" style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2.5rem", flexWrap: "wrap" }}>
            {contactUrl && (
              <SalesContactLink href={contactUrl} placement="hero" className="btn btn-primary" style={{ fontSize: "1.05rem", padding: "1rem 2rem", color: "white" }}>
                Fale Connosco <ArrowRight size={18} />
              </SalesContactLink>
            )}
            <Link href="/demos" className="btn btn-ghost" style={{ fontSize: "1rem", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
              Ver exemplos <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Right — floating invite card */}
        <div className="anim-up anim-up-d2 hero-right" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          <Link href="/demos" className="inv-preview anim-float glow" style={{ display: "block", textDecoration: "none", color: "inherit", cursor: "pointer" }}>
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
              <h3 className="inv-title">Casamento</h3>
              <p style={{ fontSize: "0.75rem", fontStyle: "italic", opacity: 0.7, margin: "0.25rem 0 0.75rem" }}>dos seus filhos</p>
              <div className="inv-names">Sheila &amp; Nélson</div>
              <div className="inv-date">19 de Dezembro, 2026 · Maputo</div>
              <button className="inv-btn">Confirmar Presença</button>
            </div>
          </Link>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section section-curved" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <Reveal className="section-center">
            <div className="section-eyebrow"><Sparkles size={13} />Funcionalidades</div>
            <h2 className="section-title">Tudo o que o vosso convite inclui</h2>
            <p className="section-sub">Cada casal recebe a sua própria instalação, com tudo incluído.</p>
          </Reveal>
          <div className="feat-grid">
            {features.map((f, i) => (
              <Reveal key={i} delay={(i % 4) * 0.08}>
                <div className="feat-card">
                  <div className="feat-icon"><f.icon size={22} /></div>
                  <h3 className="feat-title">{f.title}</h3>
                  <p className="feat-desc">{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section">
        <div className="section-inner">
          <Reveal className="section-center">
            <div className="section-eyebrow">Perguntas frequentes</div>
            <h2 className="section-title">Como funciona</h2>
          </Reveal>
          <FAQSection faqs={faqs} />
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
                  "Plataforma de convite de casamento digital, com uma instalação privada por casal, RSVP, mapa de mesas, lista de presentes via M-Pesa/e-Mola/mKesh e envio de mensagens por WhatsApp.",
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
