import Link from "next/link";
import { Heart, Sparkles, Users, Send, Star, ArrowRight, Check, Zap, Volume2, Gift, ShieldCheck, Layout } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";

const features = [
  { icon: Sparkles, title: "Convites Deslumbrantes", desc: "Templates artísticos e responsivos que encantam e funcionam perfeitamente em qualquer dispositivo." },
  { icon: Users, title: "Gestão de Convidados", desc: "Importe a sua lista com facilidade, acompanhe as confirmações em tempo real e organize por grupos." },
  { icon: Layout, title: "Mapa de Mesas Interativo", desc: "Configure a capacidade de cada mesa e permita que os convidados pesquisem os seus assentos em tempo real." },
  { icon: Gift, title: "Lista de Presentes Local", desc: "Integre carteiras móveis e transferências bancárias diretas para receber presentes em dinheiro de forma simples." },
  { icon: ShieldCheck, title: "Moderação do Mural", desc: "Modere as mensagens do Guestbook. Aprove ou remova os comentários antes de serem publicados." },
  { icon: Volume2, title: "Efeitos & Banda Sonora", desc: "Adicione música de fundo personalizada e efeitos visuais mágicos como pétalas a cair ou confetes." },
  { icon: Zap, title: "Sincronização em Tempo Real", desc: "Sincronização instantânea e segura de todas as respostas dos convidados e alterações dos noivos." },
  { icon: Send, title: "Partilha Sem Limites", desc: "Obtenha um link único personalizado do seu casamento e envie facilmente por WhatsApp ou redes sociais." },
];

const steps = [
  { n: "01", t: "Crie a sua conta", d: "Registe-se com o seu número de telemóvel em menos de 1 minuto." },
  { n: "02", t: "Personalize o convite", d: "Adicione fotos do casal, detalhes do evento e escolha o tema." },
  { n: "03", t: "Partilhe com o mundo", d: "Envie o link aos seus convidados e acompanhe as respostas." },
];

const testis = [
  { n: "Sofia & Marco", q: "O Vitana transformou o nosso convite numa experiência inesquecível!", l: "Maputo" },
  { n: "Ana & Carlos", q: "Simples, elegante e moderno. Exatamente o que precisávamos.", l: "Beira" },
  { n: "Lucia & Paulo", q: "Gerimos mais de 200 convidados sem stress. Altamente recomendado!", l: "Nampula" },
];

export default function Home() {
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
            <Star size={12} fill="currentColor" /> Plataforma #1 em Moçambique
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2.8rem,5vw,4.2rem)", fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", marginBottom: "1.5rem" }}>
            O Convite de Casamento{" "}
            <span className="grad">Perfeito</span>
            <br />começa aqui.
          </h1>
          <p style={{ fontSize: "1.125rem", lineHeight: 1.75, color: "hsl(var(--fg2))", marginBottom: "2.5rem" }}>
            Crie convites digitais deslumbrantes, organize mesas e convidados, defina uma lista de presentes e partilhe em tempo real com quem mais ama.
          </p>
          <div className="hero-cta-row" style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2.5rem", flexWrap: "wrap" }}>
            <Link href="/login?mode=signup" className="btn btn-primary" style={{ fontSize: "1.05rem", padding: "1rem 2rem", color: "white" }}>
              Criar o Meu Convite <ArrowRight size={18} />
            </Link>
            <Link href="/invite/demo" className="btn btn-ghost" style={{ fontSize: "1rem", display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
              Ver convite de exemplo <ArrowRight size={16} />
            </Link>
          </div>
          <div className="hero-social-proof" style={{ display: "flex", alignItems: "center", gap: "1rem", color: "hsl(var(--fg2))", fontSize: "0.9rem" }}>
            <div className="avatar-group">
              {["S", "A", "L", "C", "M"].map((l, i) => <div key={i} className="av">{l}</div>)}
            </div>
            <span><strong style={{ color: "hsl(var(--fg))" }}>+500 casais</strong> já criaram o seu convite</span>
          </div>
        </div>

        {/* Right — floating invite card */}
        <div className="anim-up anim-up-d2 hero-right" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
          <Link href="/invite/demo" className="inv-preview anim-float glow" style={{ display: "block", textDecoration: "none", color: "inherit", cursor: "pointer" }}>
            <div className="inv-photos">
              <div className="inv-photo inv-photo-1">
                <img src="https://images.unsplash.com/photo-1596450514735-a11fa8c52a95?auto=format&fit=crop&q=80&w=400" alt="Noiva" />
              </div>
              <div className="inv-heart"><Heart fill="hsl(var(--p))" color="hsl(var(--p))" size={20} /></div>
              <div className="inv-photo inv-photo-2">
                <img src="https://images.unsplash.com/photo-1595980074211-140b92e70e17?auto=format&fit=crop&q=80&w=400" alt="Noivo" />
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
      <section className="section" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <div className="section-center">
            <div className="section-eyebrow"><Sparkles size={13} />Por que Vitana?</div>
            <h2 className="section-title">Tudo o que precisa para o grande dia</h2>
            <p className="section-sub">Uma plataforma completa, pensada para casais modernos.</p>
          </div>
          <div className="feat-grid">
            {features.map((f, i) => (
              <div key={i} className="feat-card">
                <div className="feat-icon"><f.icon size={22} /></div>
                <h3 className="feat-title">{f.title}</h3>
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
            <div className="section-eyebrow">Como funciona</div>
            <h2 className="section-title">Pronto em 3 passos simples</h2>
          </div>
          <div className="steps-grid">
            {steps.map((s, i) => (
              <div key={i} className="step-card">
                <div className="step-num">{s.n}</div>
                <h3 className="step-title">{s.t}</h3>
                <p className="step-desc">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="section" style={{ background: "hsl(var(--bg2))" }}>
        <div className="section-inner">
          <div className="section-center">
            <div className="section-eyebrow">Depoimentos</div>
            <h2 className="section-title">O que dizem os nossos casais</h2>
          </div>
          <div className="testi-grid">
            {testis.map((t, i) => (
              <div key={i} className="testi-card">
                <div className="testi-stars">{Array(5).fill(0).map((_, j) => <Star key={j} size={14} fill="hsl(var(--p))" color="hsl(var(--p))" />)}</div>
                <p className="testi-quote">&ldquo;{t.q}&rdquo;</p>
                <div className="testi-author">
                  <div className="testi-avatar">{t.n.charAt(0)}</div>
                  <div><div className="testi-name">{t.n}</div><div className="testi-loc">{t.l}, Moçambique</div></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <div className="cta-wrap">
        <div className="cta-inner">
          <Heart fill="white" color="white" size={36} />
          <h2 className="cta-title">Pronto para criar o convite dos seus sonhos?</h2>
          <p className="cta-sub">Junte-se a mais de 500 casais que já escolheram o Vitana.</p>
          <Link href="/login?mode=signup" className="btn-white">Começar Agora — É Grátis <ArrowRight size={18} /></Link>
        </div>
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
