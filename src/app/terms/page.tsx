import { Metadata } from "next";
import Link from "next/link";
import { Heart, ArrowLeft, Shield } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { buildSalesContactUrl, getSalesContact } from "@/lib/instance-mode";

export const metadata: Metadata = {
  title: "Termos e Condições de Serviço",
  description: "Termos e condições do Vitana.rsvp: como é preparada a instalação privada de cada casal, uso do painel e do WhatsApp, conservação dos dados e privacidade dos convidados.",
  alternates: {
    canonical: "/terms",
  },
};

const h2Style = { fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" } as const;
const pStyle = { color: "hsl(var(--fg2))", margin: 0 } as const;
const pNextStyle = { color: "hsl(var(--fg2))", margin: "0.75rem 0 0" } as const;
const listStyle = { color: "hsl(var(--fg2))", margin: "0.75rem 0 0", paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem" } as const;

/**
 * The brand site's terms (vitana.rsvp, INSTANCE_MODE=marketing only — 404s on
 * a couple's instance, see src/lib/instance-routes.ts). They describe the
 * service as it's sold: we set up and host one private instance per couple;
 * there is no self-serve signup.
 */
export default function TermsPage() {
  const { whatsapp, email } = getSalesContact();
  const whatsappUrl = whatsapp ? buildSalesContactUrl({ whatsapp, email: null }, "Olá! Tenho uma questão sobre o Vitana.rsvp.") : null;

  return (
    <>
      {/* Mesh Background */}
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
            <Link href="/" className="nav-entrar" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ArrowLeft size={16} /> Voltar ao Início
            </Link>
          </div>
        </div>
      </nav>

      {/* TERMS CONTENT CONTAINER */}
      <main style={{ minHeight: "100vh", padding: "8rem 1.5rem 5rem", maxWidth: "800px", margin: "0 auto" }}>
        <div className="terms-card anim-up">
          
          {/* Header */}
          <div style={{ borderBottom: "1px solid hsl(var(--border))", paddingBottom: "1.5rem", marginBottom: "2rem" }}>
            <div style={{ display: "inline-flex", padding: "0.5rem 1rem", borderRadius: "999px", background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "1rem", alignItems: "center", gap: "0.4rem" }}>
              <Shield size={13} /> Documento Legal
            </div>
            <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2rem, 4vw, 2.5rem)", fontWeight: 700, color: "hsl(var(--fg))", lineHeight: 1.15 }}>
              Termos e Condições de Serviço
            </h1>
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.88rem", marginTop: "0.5rem" }}>
              Última actualização: 7 de Outubro de 2026
            </p>
          </div>

          {/* Terms Text */}
          <div className="terms-body" style={{ color: "hsl(var(--fg))", fontSize: "0.98rem", lineHeight: 1.75, display: "flex", flexDirection: "column", gap: "2rem" }}>

            <section>
              <h2 style={h2Style}>1. Objecto e Definições</h2>
              <p style={pStyle}>
                O <strong>Vitana.rsvp</strong> (adiante designado por &ldquo;Vitana&rdquo; ou &ldquo;nós&rdquo;) é um serviço de convites de casamento digitais. Para cada casal que o contrata (adiante &ldquo;o casal&rdquo;), preparamos e alojamos uma <strong>instalação privada</strong>, num endereço próprio (por exemplo, <em>ana-e-joao.vitana.rsvp</em>), com um painel para criar e editar os convites e gerir convidados, confirmações de presença, mesas, programa, lista de presentes e mensagens. Ao contratar ou utilizar o serviço, o casal aceita estes Termos e Condições.
              </p>
              <p style={pNextStyle}>
                A Vitana fornece exclusivamente a ferramenta digital. A Vitana <strong>não é uma agência de organização de casamentos, empresa de catering, fornecedor de espaços ou qualquer outro prestador de serviços relacionados com a realização física do evento</strong>. A organização, planeamento e execução do casamento em si — incluindo a escolha e contratação de fornecedores, local, data e demais aspectos logísticos — é da inteira e exclusiva responsabilidade do casal.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>2. Contratação e Preparação da Instalação</h2>
              <p style={pStyle}>
                Não existe registo automático: o serviço é contratado contactando-nos directamente. O preço e a forma de pagamento são acordados com o casal antes de prepararmos a instalação.
              </p>
              <ul style={listStyle}>
                <li><strong>Modelo escolhido:</strong> se o casal escolher um dos exemplos públicos, a instalação é entregue já com um convite em rascunho nesse modelo, que o casal pode depois alterar livremente.</li>
                <li><strong>Entrega do acesso:</strong> entregamos ao casal o endereço do painel e uma palavra-passe temporária, que deve ser alterada no primeiro acesso.</li>
                <li><strong>Vários convites:</strong> na mesma instalação o casal pode criar mais do que um convite (por exemplo, um para cada dia do casamento), cada um com o seu próprio endereço, programa e lista de convidados.</li>
              </ul>
            </section>

            <section>
              <h2 style={h2Style}>3. Acesso ao Painel</h2>
              <p style={pStyle}>
                O acesso ao painel faz-se com o número de telemóvel do casal e uma palavra-passe pessoal e intransmissível. O casal é responsável por manter a confidencialidade das suas credenciais e por todas as actividades realizadas no seu painel. Por segurança, o acesso é bloqueado temporariamente após várias tentativas falhadas, e alterar a palavra-passe termina todas as outras sessões abertas. A recuperação da palavra-passe por e-mail só está disponível se tiver sido configurada uma conta de e-mail para a instalação.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>4. Links dos Convidados</h2>
              <p style={pStyle}>
                Cada convidado recebe um link pessoal, com um código aleatório, que lhe dá acesso ao convite e à confirmação de presença sem necessidade de registo. Qualquer pessoa que tenha esse link consegue abrir o convite e responder em nome do convidado, pelo que o casal é responsável por enviar cada link apenas à pessoa a quem se destina. O mesmo se aplica ao link de pré-visualização do convite, que pode ser aberto por quem o receber.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>5. Conteúdo do Casal e Uso Aceitável</h2>
              <p style={pStyle}>
                O casal é o único e legítimo responsável por todos os textos, fotografias, vídeos e músicas que coloca nos seus convites, e garante que tem o direito de os utilizar. O mural de felicitações pode ser configurado para que as mensagens dos convidados só sejam publicadas depois de aprovadas pelo casal.
              </p>
              <p style={pNextStyle}>
                As ferramentas de convite, confirmação de presença, mensagens e mural destinam-se exclusivamente ao casamento do casal. É proibido utilizá-las para spam, publicidade, conteúdo ilegal ou ofensivo, ou links maliciosos. Reservamo-nos o direito de remover conteúdo ou suspender uma instalação que viole estas regras, a lei ou direitos de terceiros.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>6. Mensagens por WhatsApp e E-mail</h2>
              <p style={pStyle}>
                As mensagens aos convidados são enviadas a partir do <strong>número de WhatsApp do próprio casal</strong>, ligado à instalação com a sua autorização, e os e-mails (como a recuperação da palavra-passe) a partir de uma conta de e-mail do casal. Nada é enviado em nome da Vitana. Estes canais são opcionais.
              </p>
              <ul style={listStyle}>
                <li><strong>Responsabilidade pelo envio:</strong> o casal decide a quem e quando envia mensagens e deve respeitar os termos de utilização do WhatsApp. O envio de muitas mensagens a pessoas que não conhecem o número pode levar o WhatsApp a restringir ou bloquear esse número, o que não é da responsabilidade da Vitana.</li>
                <li><strong>Entrega:</strong> a entrega das mensagens depende do WhatsApp, dos fornecedores de e-mail e das redes móveis, pelo que não garantimos que todas as mensagens cheguem ou cheguem a tempo.</li>
              </ul>
            </section>

            <section>
              <h2 style={h2Style}>7. Alojamento, Conservação e Encerramento</h2>
              <p style={pStyle}>
                Cada instalação tem a sua própria base de dados, separada da dos outros casais, e os ficheiros (fotografias, vídeos e músicas) são guardados em armazenamento na nuvem. Não há um prazo único para todos: o período durante o qual a instalação fica activa varia de casal para casal e é definido na instalação de cada um, de acordo com o que for combinado com o casal.
              </p>
              <p style={pNextStyle}>
                No fim desse período, a instalação é desligada e os seus dados e ficheiros são apagados de forma permanente. Antes disso, o casal pode pedir-nos uma cópia da lista de convidados e das suas fotografias.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>8. Responsabilidade e Disponibilidade</h2>
              <p style={pStyle}>
                Fazemos todos os esforços para que o convite esteja disponível, em especial nos dias próximos do casamento, e evitamos actualizações à instalação na semana que antecede o evento. Ainda assim, o serviço é fornecido &ldquo;tal como está&rdquo;, e não nos responsabilizamos por indisponibilidades técnicas temporárias, manutenções ou casos de força maior que impeçam o acesso ao painel ou ao convite.
              </p>
              <p style={pNextStyle}>
                A Vitana também não se responsabiliza pela realização, qualidade ou sucesso do casamento, por actos ou omissões de fornecedores contratados pelo casal (local, catering, decoração, entre outros), pela conduta ou comparência dos convidados, nem por decisões tomadas pelo casal no uso do painel.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>9. Privacidade e Dados dos Convidados</h2>
              <p style={pStyle}>
                Os dados dos convidados (nomes, contactos, confirmações, restrições alimentares e mensagens) servem unicamente para a organização do casamento pelo casal. Só o casal tem acesso a eles através do painel; a Vitana só os consulta quando necessário para prestar apoio técnico ou manter a instalação a funcionar, e nunca os partilha com terceiros nem os utiliza para fins comerciais ou de publicidade.
              </p>
              <p style={pNextStyle}>
                Este site e os convites podem usar ferramentas de estatísticas de utilização para percebermos como são utilizados e os melhorarmos.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>10. Alterações a estes Termos</h2>
              <p style={pStyle}>
                Podemos actualizar estes Termos e Condições. A versão em vigor é sempre a publicada nesta página, com a data da última actualização no topo.
              </p>
            </section>

            <section>
              <h2 style={h2Style}>11. Contactos</h2>
              <p style={pStyle}>
                Para contratar o serviço, pedir apoio técnico ou apresentar dúvidas e reclamações, contacte-nos
                {whatsappUrl && <> por <SalesContactLink href={whatsappUrl} placement="terms" style={{ color: "hsl(var(--p))", textDecoration: "underline" }}>WhatsApp</SalesContactLink></>}
                {whatsappUrl && email && " ou"}
                {email && <> por e-mail para <a href={`mailto:${email}`} style={{ color: "hsl(var(--p))", textDecoration: "underline" }}>{email}</a></>}
                {!whatsappUrl && !email && " através dos contactos que lhe indicámos"}.
              </p>
            </section>

          </div>

          {/* Footer inside card */}
          <div style={{ borderTop: "1px solid hsl(var(--border))", marginTop: "2.5rem", paddingTop: "1.5rem", textAlign: "center" }}>
            <Link href="/" className="btn btn-ghost" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontSize: "0.95rem" }}>
              <ArrowLeft size={16} /> Voltar à página principal
            </Link>
          </div>

        </div>
      </main>
    </>
  );
}
