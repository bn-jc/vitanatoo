import { Metadata } from "next";
import Link from "next/link";
import { Heart, ArrowLeft, Shield, Clock, CreditCard, Users } from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";

export const metadata: Metadata = {
  title: "Termos e Condições de Serviço",
  description: "Consulte os termos e condições oficiais da plataforma Vitana.rsvp. Informações sobre criação antecipada de convites, limites de armazenamento de 100MB e políticas de privacidade.",
};

export default function TermsPage() {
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
              Última actualização: 14 de Setembro de 2026
            </p>
          </div>

          {/* Quick Info Blocks */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
            <div style={{ padding: "1rem", borderRadius: "1rem", background: "hsl(var(--bg))", border: "1px solid hsl(var(--border))" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.25rem" }}>
                <Clock size={16} /> Período de Graça
              </div>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", margin: 0 }}>Criação e testes gratuitos durante as primeiras 24 horas.</p>
            </div>
            <div style={{ padding: "1rem", borderRadius: "1rem", background: "hsl(var(--bg))", border: "1px solid hsl(var(--border))" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))", fontWeight: 700, fontSize: "0.9rem", marginBottom: "0.25rem" }}>
                <CreditCard size={16} /> Pagamento Único
              </div>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", margin: 0 }}>Ativação sem mensalidades via M-Pesa, e-Mola ou mKesh.</p>
            </div>
          </div>

          {/* Terms Text */}
          <div className="terms-body" style={{ color: "hsl(var(--fg))", fontSize: "0.98rem", lineHeight: 1.75, display: "flex", flexDirection: "column", gap: "2rem" }}>
            
            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                1. Objecto e Definições
              </h2>
              <p style={{ color: "hsl(var(--fg2))", margin: 0 }}>
                A plataforma <strong>Vitana.rsvp</strong> (adiante designada por &ldquo;Plataforma&rdquo; ou &ldquo;Vitana&rdquo;) é um serviço digital concebido para a criação, edição e alojamento de convites de casamento interativos, gestão de convidados, mapas de mesas e lista de presentes. Ao registar-se ou utilizar a Plataforma, o utilizador aceita integralmente estes Termos e Condições.
              </p>
              <p style={{ color: "hsl(var(--fg2))", margin: "0.75rem 0 0" }}>
                A Vitana fornece exclusivamente a ferramenta de software para que o casal crie e faça a gestão do seu próprio convite digital. A Vitana <strong>não é uma agência de organização de casamentos, empresa de catering, fornecedor de espaços ou qualquer outro prestador de serviços relacionados com a realização física do evento</strong>. A organização, planeamento e execução do casamento em si — incluindo a escolha e contratação de fornecedores, local, data e demais aspectos logísticos do evento — é da inteira e exclusiva responsabilidade do casal de noivos.
              </p>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                2. Registo e Autenticação
              </h2>
              <p style={{ color: "hsl(var(--fg2))", margin: 0 }}>
                O acesso à plataforma é realizado exclusivamente através do número de telemóvel do utilizador e de uma palavra-passe pessoal e intransmissível. O utilizador é inteiramente responsável por manter a confidencialidade das suas credenciais e por todas as atividades que ocorram na sua conta.
              </p>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                3. Planos, Pagamentos e Ativação
              </h2>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
                O Vitana funciona sob o modelo de compra única por convite. 
              </p>
              <ul style={{ color: "hsl(var(--fg2))", margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <li><strong>Período de Graça:</strong> Cada novo convite beneficia de um período de teste gratuito de 24 horas. Findo este período, o convite entra em modo de Demonstração (com marcas de água e limitações de acesso) até que o pagamento seja submetido e validado.</li>
                <li><strong>Modo de Teste de Fluxo:</strong> Para permitir que os noivos testem todas as funcionalidades antes do pagamento, o primeiro convidado adicionado à lista (o mais antigo por data de criação) é designado como Convidado de Teste. O link exclusivo deste convidado ignora o bloqueio de pagamento, permitindo simular e testar por completo o fluxo de RSVP, mensagens no Mural e reserva de presentes no modo de Demonstração.</li>
                <li><strong>Métodos de Pagamento:</strong> Aceitamos pagamentos locais através de carteiras móveis moçambicanas (M-Pesa, e-Mola e mKesh).</li>
                <li><strong>Validação Manual:</strong> Após o envio do pagamento, o utilizador deve submeter a referência da transação no seu painel. A validação é efetuada manualmente pela nossa equipa de contabilidade num prazo máximo de 12 horas.</li>
                <li><strong>Processamento das Cobranças:</strong> A Vitana não é uma operadora de moeda móvel nem processa diretamente as transações de M-Pesa, e-Mola ou mKesh — estas são efetuadas pelo utilizador diretamente junto das respectivas operadoras. A Vitana não se responsabiliza por falhas, atrasos, cobranças indevidas ou quaisquer outros erros ocorridos na rede ou nos sistemas dessas operadoras de moeda móvel. Recomenda-se que o utilizador conserve o comprovativo da transação até à confirmação da ativação do convite.</li>
              </ul>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                4. Conteúdo do Utilizador e Moderação
              </h2>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
                O casal de noivos é o único e legítimo responsável por todos os textos, imagens, vídeos e músicas carregados na Plataforma. O Vitana disponibiliza ferramentas de moderação em tempo real (como a aprovação prévia de mensagens no Mural de Felicitações), devendo o utilizador zelar pelo bom uso e respeito aos bons costumes. Reservamo-nos o direito de remover qualquer conteúdo que viole os direitos de propriedade de terceiros ou contenha linguagem abusiva.
              </p>
              <ul style={{ color: "hsl(var(--fg2))", margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <li><strong>Uso Aceitável do RSVP e Mural:</strong> As ferramentas de comunicação, mural de felicitações e confirmação de presença (RSVP) destinam-se exclusivamente à gestão do evento de casamento associado. É expressamente proibido o uso destas funcionalidades para o envio de spam, publicidade ou links maliciosos.</li>
                <li><strong>Envio de Notificações:</strong> Caso utilize as nossas funcionalidades de notificação (como SMS ou e-mails automáticos aos convidados), o utilizador aceita que estes serviços dependem de operadoras parceiras, não sendo a Plataforma responsável por atrasos ou falhas na entrega nas redes de telecomunicações móveis locais.</li>
              </ul>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                5. Alojamento e Armazenamento
              </h2>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
                Todos os ficheiros de média (imagens, vídeos de história e músicas de fundo) carregados na Plataforma são armazenados em servidores de alta velocidade e cloud buckets seguros. O utilizador garante que possui os direitos de autor das fotografias e ficheiros de música utilizados no seu convite.
              </p>
              <ul style={{ color: "hsl(var(--fg2))", margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <li><strong>Criação Antecipada:</strong> Os convites apenas podem ser criados com uma antecedência de até 90 dias antes da data do evento.</li>
                <li><strong>Período de Conservação:</strong> O convite permanecerá ativo e disponível para consulta pública por um período máximo de 30 dias após a data oficial do evento, sendo depois removido permanentemente dos nossos servidores.</li>
                <li><strong>Limite de Armazenamento:</strong> Cada utilizador dispõe de uma quota limite de 100MB de armazenamento na nuvem para carregar as suas imagens, áudios e vídeos. Ficheiros que excedam esta quota ou os limites individuais por tipo de ficheiro serão rejeitados pela Plataforma.</li>
              </ul>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                6. Responsabilidade e Disponibilidade
              </h2>
              <p style={{ color: "hsl(var(--fg2))", marginBottom: "0.75rem" }}>
                Embora envidemos todos os esforços para garantir uma disponibilidade de 99.9% do serviço, o Vitana é fornecido &ldquo;tal como está&rdquo;. Não nos responsabilizamos por indisponibilidades técnicas temporárias, manutenções programadas ou falhas de força maior que impossibilitem o acesso à Plataforma ou ao convite no dia oficial do evento.
              </p>
              <p style={{ color: "hsl(var(--fg2))", margin: 0 }}>
                Da mesma forma, a Vitana não se responsabiliza pela realização, qualidade ou sucesso do evento de casamento em si, por atos ou omissões de fornecedores externos contratados pelo casal (local, catering, decoração, entre outros), pela conduta ou comparência dos convidados, nem por decisões tomadas pelo casal no uso das funcionalidades da Plataforma. A Vitana disponibiliza apenas a ferramenta digital de apoio à gestão do convite e do RSVP.
              </p>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                7. Privacidade e Dados dos Convidados
              </h2>
              <p style={{ color: "hsl(var(--fg2))", margin: 0 }}>
                Os dados dos convidados recolhidos através dos formulários de RSVP (nomes, contactos, restrições alimentares e presenças) são estritamente confidenciais, servem unicamente para a organização do evento pelo casal e nunca serão partilhados com terceiros ou utilizados para fins comerciais pela Plataforma.
              </p>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                8. Política de Reembolso
              </h2>
              <p style={{ color: "hsl(var(--fg2))", margin: 0 }}>
                Devido à natureza imediata do serviço digital e ao fornecimento do período de teste gratuito de 24 horas, bem como do Modo de Teste de Fluxo (que permite simular e avaliar na totalidade todas as funcionalidades da Plataforma antes da compra através do link do convidado de teste), <strong>não são efetuados reembolsos</strong> após a ativação oficial do convite pela contabilidade.
              </p>
            </section>

            <section>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" }}>
                9. Apoio ao Cliente e Contactos
              </h2>
              <p style={{ color: "hsl(var(--fg2))", margin: 0 }}>
                Para suporte técnico, dúvidas de faturação ou reclamações, por favor contacte-nos através do e-mail de suporte configurado no recibo de pagamento ou pelo WhatsApp de suporte disponibilizado no rodapé do seu painel.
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
