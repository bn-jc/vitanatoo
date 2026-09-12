import Link from "next/link";
import Image from "next/image";
import { Heart, Sparkles, Users, Send, Star, ArrowRight, Check, MessageCircle, Volume2, Gift, ShieldCheck, Layout } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { prisma } from "@/lib/db";
import { DEFAULT_CONFIG } from "@/lib/config-defaults";
import FAQSection from "@/components/marketing/FAQSection";
import Reveal from "@/components/marketing/Reveal";

const faqs = [
  {
    q: "É seguro pagar com M-Pesa, e-Mola ou mKesh?",
    a: "Sim. Não pedimos nem guardamos dados de cartões — paga diretamente através da sua própria carteira móvel para o número da Vitana, e confirma o pagamento submetendo a referência da transação. A nossa equipa valida cada pagamento manualmente.",
  },
  {
    q: "Quanto tempo demora a criar o convite?",
    a: "A maioria dos casais tem o convite pronto em menos de 20 minutos: escolha um template, adicione as fotos e os detalhes do evento, e está pronto a partilhar.",
  },
  {
    q: "Posso experimentar antes de pagar?",
    a: "Sim. Pode criar e personalizar o seu convite gratuitamente e adicionar o primeiro convidado como \"Teste de Fluxo\" — isso permite-lhe experimentar o RSVP, o mural e a lista de presentes exatamente como um convidado real veria, sem qualquer custo.",
  },
  {
    q: "Os meus convidados precisam de criar conta?",
    a: "Não. Os convidados acedem ao convite através de um link único, sem necessidade de registo, aplicação ou palavra-passe.",
  },
  {
    q: "Posso alterar o convite depois de o publicar?",
    a: "Sim, pode editar textos, fotos, convidados e configurações a qualquer momento a partir do seu painel — as alterações refletem-se imediatamente no link que já partilhou.",
  },
];

const features = [
  { icon: Sparkles, title: "Convites Deslumbrantes", desc: "Templates artísticos e responsivos que encantam e funcionam perfeitamente em qualquer dispositivo." },
  { icon: Users, title: "Gestão de Convidados", desc: "Importe a sua lista de Excel/CSV com facilidade, acompanhe as confirmações e organize por grupos e famílias." },
  { icon: Layout, title: "Mapa de Mesas Interativo", desc: "Configure a capacidade de cada mesa e permita que os convidados pesquisem os seus assentos." },
  { icon: Gift, title: "Lista de Presentes Local", desc: "Receba presentes em dinheiro via M-Pesa, e-Mola ou mKesh, ou liste itens específicos que os convidados podem reservar." },
  { icon: ShieldCheck, title: "Moderação do Mural", desc: "Modere as mensagens do Guestbook. Aprove ou remova os comentários antes de serem publicados." },
  { icon: Volume2, title: "Efeitos & Banda Sonora", desc: "Adicione música de fundo personalizada e efeitos visuais mágicos como pétalas a cair ou confetes." },
  { icon: MessageCircle, title: "Envio em Massa por WhatsApp", desc: "Contacte todos os convidados pendentes com um clique, com modelos de mensagem prontos e acompanhamento de quem já foi contactado." },
  { icon: Send, title: "Partilha Sem Limites", desc: "Obtenha um link único personalizado do seu casamento e envie facilmente por WhatsApp ou redes sociais." },
];

const steps = [
  { n: "01", t: "Crie a sua conta", d: "Registe-se com o seu número de telemóvel em menos de 1 minuto." },
  { n: "02", t: "Personalize o convite", d: "Adicione fotos do casal, detalhes do evento e escolha o tema." },
  { n: "03", t: "Partilhe com o mundo", d: "Envie o link aos seus convidados e acompanhe as respostas." },
];

async function getPricingTiers() {
  const keys = ["price_tier1", "price_tier2", "price_tier3", "tier1_max_guests", "tier2_max_guests"];
  let configMap: Record<string, string> = {};
  try {
    const rows = await prisma.platformConfig.findMany({ where: { key: { in: keys } } });
    configMap = rows.reduce(
      (acc: Record<string, string>, r: { key: string; value: string }) => ({ ...acc, [r.key]: r.value }),
      {} as Record<string, string>
    );
  } catch {
    // fall through to defaults below
  }
  const cfg = (key: string) => configMap[key] ?? DEFAULT_CONFIG[key];
  const fmt = (centavos: string) => `${(parseInt(centavos, 10) / 100).toFixed(0)}`;

  return [
    {
      id: "tier1",
      label: "Básico",
      price: fmt(cfg("price_tier1")),
      guestLine: `Até ${cfg("tier1_max_guests")} convidados`,
      features: ["Todas as funcionalidades", "Link único do convite", "Suporte básico"],
    },
    {
      id: "tier2",
      label: "Standard",
      price: fmt(cfg("price_tier2")),
      guestLine: `Até ${cfg("tier2_max_guests")} convidados`,
      features: ["Todas as funcionalidades", "Link único do convite", "Suporte prioritário"],
      popular: true,
    },
    {
      id: "tier3",
      label: "Premium",
      price: fmt(cfg("price_tier3")),
      guestLine: "Convidados ilimitados",
      features: ["Todas as funcionalidades", "Link único do convite", "Suporte VIP"],
    },
  ];
}

export default async function Home() {
  const tiers = await getPricingTiers();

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
            <div className="nav-divider" />
            <Link href="/login" className="nav-entrar">
              Entrar
            </Link>
            <Link href="/login?mode=signup" className="nav-cta">
              Começar Grátis
            </Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero-section" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", gap: "5rem", padding: "8rem 2rem 5rem", maxWidth: "1200px", margin: "0 auto" }}>
        {/* Left */}
        <div className="anim-up hero-left" style={{ flex: 1, maxWidth: 560 }}>
          <div className="badge-primary badge" style={{ marginBottom: "1.75rem" }}>
            <Star size={12} fill="currentColor" /> Feito para casais em Moçambique
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2.8rem,5vw,4.2rem)", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", marginBottom: "1.5rem" }}>
            O Convite de Casamento{" "}
            <span className="grad">Perfeito</span>
            <br />começa aqui.
          </h1>
          <p style={{ fontSize: "1.125rem", lineHeight: 1.75, color: "hsl(var(--fg2))", marginBottom: "2.5rem" }}>
            Crie convites digitais deslumbrantes, organize mesas e convidados, defina uma lista de presentes e partilhe com quem mais ama.
          </p>
          <div className="hero-cta-row" style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2.5rem", flexWrap: "wrap" }}>
            <Link href="/login?mode=signup" className="btn btn-primary" style={{ fontSize: "1.05rem", padding: "1rem 2rem", color: "white" }}>
              Criar o Meu Convite <ArrowRight size={18} />
            </Link>
            <Link href="/invite/demo" className="btn btn-ghost" style={{ fontSize: "1rem", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
              Ver convite de exemplo <ArrowRight size={16} />
            </Link>
          </div>
          <div className="hero-social-proof" style={{ display: "flex", alignItems: "center", gap: "0.6rem", color: "hsl(var(--fg2))", fontSize: "0.9rem" }}>
            <ShieldCheck size={16} />
            <span>Pagamento local via <strong style={{ color: "hsl(var(--fg))" }}>M-Pesa, e-Mola ou mKesh</strong> — sem cartão de crédito</span>
          </div>
        </div>

        {/* Right — floating invite card */}
        <div className="anim-up anim-up-d2 hero-right" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          <Link href="/invite/demo" className="inv-preview anim-float glow" style={{ display: "block", textDecoration: "none", color: "inherit", cursor: "pointer" }}>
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
              <p className="inv-eyebrow">Convidam vos ao</p>
              <h3 className="inv-title">Casamento</h3>
              <p style={{ fontSize: "0.75rem", fontStyle: "italic", opacity: 0.7, margin: "0.25rem 0 0.75rem" }}>dos seus filhos</p>
              <div className="inv-names">Sofia &amp; Marco</div>
              <div className="inv-date">28 de Junho, 2025 · Maputo</div>
              <button className="inv-btn">Confirmar Presença</button>
            </div>
          </Link>
          <div className="inv-chip chip-guests"><Users size={13} /><span>128 convidados</span></div>
          <div className="inv-chip chip-ok"><Check size={13} /><span>94 confirmados</span></div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section section-curved" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <Reveal className="section-center">
            <div className="section-eyebrow"><Sparkles size={13} />Por que Vitana?</div>
            <h2 className="section-title">Tudo o que precisa para o grande dia</h2>
            <p className="section-sub">Uma plataforma completa, pensada para casais modernos.</p>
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

      {/* HOW IT WORKS */}
      <section className="section">
        <div className="section-inner">
          <Reveal className="section-center">
            <div className="section-eyebrow">Como funciona</div>
            <h2 className="section-title">Pronto em 3 passos simples</h2>
          </Reveal>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <Reveal key={i} delay={i * 0.1} className="step-card-wrap">
                <div className="step-card">
                  <div className="step-num">{s.n}</div>
                  <h3 className="step-title">{s.t}</h3>
                  <p className="step-desc">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section className="section section-curved" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <Reveal className="section-center">
            <div className="section-eyebrow"><Gift size={13} />Preços</div>
            <h2 className="section-title">Um plano para cada casamento</h2>
            <p className="section-sub">Pagamento único, sem mensalidades. Ative quando estiver pronto para partilhar com os convidados.</p>
          </Reveal>
          <div className="pricing-grid">
            {tiers.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.1}>
                <div className={`pricing-card ${t.popular ? "pricing-card-popular" : ""}`}>
                  {t.popular && (
                    <div className="badge badge-primary pricing-badge">Mais Popular</div>
                  )}
                  <div className="pricing-name">{t.label}</div>
                  <div className="pricing-price">{t.price} <span>MZN</span></div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "hsl(var(--fg))" }}>{t.guestLine}</div>
                  <div className="pricing-features">
                    {t.features.map((f, i) => (
                      <div key={i} className="pricing-feature">
                        <Check size={16} /> {f}
                      </div>
                    ))}
                  </div>
                  <Link
                    href="/login?mode=signup"
                    className={`btn ${t.popular ? "btn-primary" : "btn-ghost"}`}
                    style={{ justifyContent: "center", color: t.popular ? "white" : undefined }}
                  >
                    Começar
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
          <p style={{ textAlign: "center", fontSize: "0.85rem", color: "hsl(var(--fg2))", marginTop: "2rem" }}>
            Aceitamos M-Pesa, e-Mola e mKesh.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="section">
        <div className="section-inner">
          <Reveal className="section-center">
            <div className="section-eyebrow">Perguntas Frequentes</div>
            <h2 className="section-title">Ainda tem dúvidas?</h2>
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
                url: "https://vitana.rsvp",
                logo: "https://vitana.rsvp/opengraph-image",
              },
              {
                "@type": "SoftwareApplication",
                name: "Vitana.rsvp",
                applicationCategory: "LifestyleApplication",
                operatingSystem: "Web",
                description:
                  "Plataforma de convites de casamento digitais para Moçambique, com RSVP, mapa de mesas, lista de presentes via M-Pesa/e-Mola/mKesh e envio em massa por WhatsApp.",
                offers: tiers.map((t) => ({
                  "@type": "Offer",
                  name: t.label,
                  price: t.price,
                  priceCurrency: "MZN",
                })),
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

      {/* CTA */}
      <div className="cta-wrap">
        <Reveal className="cta-inner">
          <div className="cta-heart"><Heart fill="white" color="white" size={30} /></div>
          <h2 className="cta-title">Pronto para criar o convite dos seus sonhos?</h2>
          <p className="cta-sub">Comece hoje e tenha o seu convite pronto em minutos.</p>
          <Link href="/login?mode=signup" className="btn-white">Começar Agora — É Grátis <ArrowRight size={18} /></Link>
        </Reveal>
      </div>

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
