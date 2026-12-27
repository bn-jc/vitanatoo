import { Metadata } from "next";
import BrandNav from "@/components/marketing/BrandNav";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { buildSalesContactUrl, getInstanceMode, getLandingContactMessage, getSalesContact, salesWhatsAppNumber } from "@/lib/instance-mode";
import { RETENTION_MONTHS, RETENTION_WARNING_DAYS } from "@/lib/retention";

export const metadata: Metadata = {
  title: "Termos e condições",
  description: "Termos e condições do Vitana.rsvp: a conta em vitana.rsvp, o acesso por código no WhatsApp, as mensagens aos convidados, a conservação dos dados e a privacidade dos convidados.",
  alternates: {
    canonical: "/terms",
  },
};

const h2Style = { fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.75rem", color: "hsl(var(--fg))" } as const;
const pStyle = { color: "hsl(var(--fg2))", margin: 0, textWrap: "pretty" } as const;
const pNextStyle = { color: "hsl(var(--fg2))", margin: "0.75rem 0 0", textWrap: "pretty" } as const;
const listStyle = { color: "hsl(var(--fg2))", margin: "0.75rem 0 0", paddingLeft: "1.25rem", listStyle: "disc", display: "flex", flexDirection: "column", gap: "0.5rem" } as const;
const linkStyle = { color: "hsl(var(--p))", textDecoration: "underline", textUnderlineOffset: "3px" } as const;

/**
 * The brand site's terms (marketing and platform; 404s on a couple's
 * instance, see src/lib/instance-routes.ts). They describe the shared app as
 * it runs: one account per customer on vitana.rsvp/{handle}, login by a
 * WhatsApp code, messages from the Vitana number, one database, invitations
 * deleted RETENTION_MONTHS after their event (src/lib/retention.ts,
 * docs/SHARED-APP.md). Keep them true to the code: a claim
 * here is a promise.
 */
export default function TermsPage() {
  const mode = getInstanceMode();
  const selfService = mode === "platform";
  const sales = getSalesContact();
  const { email } = sales;
  const whatsapp = salesWhatsAppNumber(sales, "Olá! Tenho uma questão sobre o Vitana.rsvp.");
  const navContactUrl = selfService ? null : buildSalesContactUrl(sales, getLandingContactMessage());

  return (
    <>
      {/* The brand pages' quiet look (globals.css, html:has(.mkt-root)). */}
      <span className="mkt-root" hidden />
      <BrandNav contactUrl={navContactUrl} selfService={selfService} homeHref="/" />

      <main style={{ padding: "8rem 1.5rem 5rem", maxWidth: "calc(68ch + 3rem)", margin: "0 auto" }}>
        <header style={{ borderBottom: "1px solid hsl(var(--border))", paddingBottom: "1.5rem", marginBottom: "2.5rem" }}>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2rem, 4vw, 2.5rem)", fontWeight: 700, color: "hsl(var(--fg))", lineHeight: 1.15, textWrap: "balance" }}>
            Termos e condições de serviço
          </h1>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.88rem", marginTop: "0.5rem" }}>
            Última actualização: 27 de Dezembro de 2026
          </p>
        </header>

        <div style={{ color: "hsl(var(--fg))", fontSize: "1rem", lineHeight: 1.75, display: "flex", flexDirection: "column", gap: "2.25rem" }}>

          <section>
            <h2 style={h2Style}>1. Objecto e definições</h2>
            <p style={pStyle}>
              O <strong>Vitana.rsvp</strong> (adiante &ldquo;Vitana&rdquo; ou &ldquo;nós&rdquo;) é um serviço de convites digitais para casamentos e aniversários, em <em>vitana.rsvp</em>. Cada cliente (adiante &ldquo;o cliente&rdquo;: quem cria a conta e organiza o evento, seja um casal, uma família ou outra pessoa) tem uma conta com o seu próprio endereço (por exemplo, <em>vitana.rsvp/ana-e-joao</em>) e um painel para criar e editar os convites e gerir convidados, confirmações de presença, mesas, programa, lista de presentes e mensagens. Ao criar uma conta ou utilizar o serviço, o cliente aceita estes Termos e Condições.
            </p>
            <p style={pNextStyle}>
              A Vitana fornece exclusivamente a ferramenta digital. A Vitana <strong>não é uma agência de organização de eventos, empresa de catering, fornecedor de espaços ou qualquer outro prestador de serviços relacionados com a realização física do evento</strong>. A organização, planeamento e execução do evento em si, incluindo a escolha e contratação de fornecedores, local, data e demais aspectos logísticos, é da inteira e exclusiva responsabilidade do cliente.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>2. A conta</h2>
            <p style={pStyle}>
              A conta é criada pelo próprio cliente, em <em>vitana.rsvp/criar-conta</em>, ou por nós, a pedido do cliente. Para a criar indicam-se o nome, um número de telemóvel moçambicano, um e-mail e o endereço da conta.
            </p>
            <ul style={listStyle}>
              <li><strong>Um número por conta:</strong> o número de telemóvel identifica a conta e não pode ser usado noutra.</li>
              <li><strong>Vários convites:</strong> na mesma conta o cliente pode criar mais do que um convite (por exemplo, um para cada dia do casamento), cada um com o seu próprio endereço, programa e lista de convidados.</li>
              {selfService && <li><strong>Plano:</strong> para publicar um convite e enviar mensagens é preciso um plano, pago uma vez. Quando o pagamento é feito online, decorre na página da Zenofy, que trata do pagamento por nós, e o plano fica activo assim que ela o confirmar. Não recebemos nem guardamos os dados do cartão ou o PIN da carteira móvel. Se um pagamento for devolvido, o plano que activou deixa de estar activo.</li>}
            </ul>
          </section>

          <section>
            <h2 style={h2Style}>3. Acesso ao painel</h2>
            <p style={pStyle}>
              Não há palavra-passe: para entrar no painel, o cliente indica o seu número de telemóvel e recebe por WhatsApp, nesse número, um código de 6 dígitos, válido durante 5 minutos. Por segurança, após 5 códigos errados o acesso fica bloqueado durante 15 minutos. O código é pessoal e não deve ser partilhado com ninguém; o cliente é responsável pelo seu telemóvel e por todas as actividades realizadas no seu painel. Sem acesso ao WhatsApp nesse número não é possível receber o código.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>4. Links dos convidados</h2>
            <p style={pStyle}>
              Cada convidado recebe um link pessoal, com um código aleatório, que lhe dá acesso ao convite e à confirmação de presença sem necessidade de registo. Qualquer pessoa que tenha esse link consegue abrir o convite e responder em nome do convidado, pelo que o cliente é responsável por enviar cada link apenas à pessoa a quem se destina. O mesmo se aplica ao link de pré-visualização do convite, que pode ser aberto por quem o receber.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>5. Conteúdo do cliente e uso aceitável</h2>
            <p style={pStyle}>
              O cliente é o único e legítimo responsável por todos os textos, fotografias, vídeos e músicas que coloca nos seus convites, e garante que tem o direito de os utilizar. O mural de felicitações pode ser configurado para que as mensagens dos convidados só sejam publicadas depois de aprovadas pelo cliente.
            </p>
            <p style={pNextStyle}>
              As ferramentas de convite, confirmação de presença, mensagens e mural destinam-se exclusivamente ao evento do cliente. É proibido utilizá-las para spam, publicidade, conteúdo ilegal ou ofensivo, ou links maliciosos. Reservamo-nos o direito de remover conteúdo ou suspender uma conta que viole estas regras, a lei ou direitos de terceiros.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>6. Mensagens por WhatsApp</h2>
            <p style={pStyle}>
              As mensagens aos convidados (convite, lembretes, informação da mesa, respostas à confirmação, agradecimento e lista de presentes) são enviadas a partir do <strong>número de WhatsApp da Vitana</strong>, partilhado por todos os clientes, em nome do cliente. São modelos de mensagem aprovados pelo WhatsApp, preenchidos com os dados do convite, pelo que o seu texto não pode ser alterado no painel. As respostas dos convidados pelos botões da mensagem ficam registadas no painel do cliente.
            </p>
            <ul style={listStyle}>
              <li><strong>Responsabilidade pelo envio:</strong> o cliente decide a quem e quando envia mensagens, e deve enviá-las apenas aos seus convidados. Como o número é partilhado, mensagens enviadas a quem não as espera prejudicam todos os clientes: podemos limitar ou suspender o envio de mensagens de uma conta que o faça.</li>
              <li><strong>Entrega:</strong> a entrega das mensagens depende do WhatsApp e das redes móveis, pelo que não garantimos que todas as mensagens cheguem ou cheguem a tempo. As mensagens que o WhatsApp indica não ter entregado aparecem no painel como falhadas, para o cliente as reenviar.</li>
            </ul>
          </section>

          <section>
            <h2 style={h2Style}>7. Alojamento, conservação e eliminação</h2>
            <p style={pStyle}>
              Todas as contas funcionam no mesmo serviço e na mesma base de dados; os dados de cada conta só são acessíveis ao seu titular e, nos termos da secção 9, à equipa da Vitana. Os ficheiros (fotografias, vídeos e músicas) são guardados em armazenamento na nuvem.
            </p>
            <p style={pNextStyle}>
              Cada convite é apagado automaticamente <strong>{RETENTION_MONTHS} meses depois da data do evento</strong>, de forma permanente, com os seus convidados, respostas, mensagens e os ficheiros que carregou. Durante os {RETENTION_WARNING_DAYS} dias anteriores, o painel do convite avisa da data. Os convites sem data do evento não são apagados automaticamente.
            </p>
            <p style={pNextStyle}>
              Antes disso, o cliente pode exportar a lista de convidados para Excel no painel, pedir-nos uma cópia das suas fotografias, ou apagar ele próprio qualquer convite, a qualquer momento. A conta (nome, telemóvel e e-mail do titular) fica até o cliente pedir que seja apagada, pelos contactos da secção 11.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>8. Responsabilidade e disponibilidade</h2>
            <p style={pStyle}>
              Fazemos todos os esforços para que os convites estejam disponíveis, em especial nos dias próximos de cada evento. Ainda assim, o serviço é fornecido &ldquo;tal como está&rdquo;, e não nos responsabilizamos por indisponibilidades técnicas temporárias, manutenções ou casos de força maior que impeçam o acesso ao painel, ao convite ou ao envio de mensagens.
            </p>
            <p style={pNextStyle}>
              A Vitana também não se responsabiliza pela realização, qualidade ou sucesso do evento, por actos ou omissões de fornecedores contratados pelo cliente (local, catering, decoração, entre outros), pela conduta ou comparência dos convidados, nem por decisões tomadas pelo cliente no uso do painel.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>9. Privacidade e dados dos convidados</h2>
            <p style={pStyle}>
              Os dados dos convidados (nomes, números de telefone, confirmações, acompanhantes, mesas e mensagens) servem unicamente para a organização do evento pelo cliente, e só o cliente os vê no seu painel. A equipa da Vitana pode abrir o painel de uma conta para prestar apoio técnico, por exemplo quando o cliente nos pede ajuda, ou para manter o serviço a funcionar; o que alterar nessa altura fica guardado no convite do cliente, e cada um desses acessos fica registado.
            </p>
            <p style={pNextStyle}>
              Não vendemos nem utilizamos estes dados para fins comerciais ou de publicidade, e só os partilhamos com os fornecedores de que o serviço precisa para funcionar: o WhatsApp (Meta), que entrega as mensagens, e os serviços de alojamento e armazenamento.{selfService && " Quem paga o plano online tem também o seu nome, telemóvel e e-mail enviados à Zenofy, para o pagamento."} O nome, telemóvel e e-mail do titular servem para gerir a conta e o contactar sobre ela.
            </p>
            <p style={pNextStyle}>
              Este site e os convites podem usar ferramentas de estatísticas de utilização para percebermos como são utilizados e os melhorarmos.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>10. Alterações a estes termos</h2>
            <p style={pStyle}>
              Podemos actualizar estes Termos e Condições. A versão em vigor é sempre a publicada nesta página, com a data da última actualização no topo.
            </p>
          </section>

          <section>
            <h2 style={h2Style}>11. Contactos</h2>
            <p style={pStyle}>
              Para pedir uma conta ou apoio técnico, apagar a sua conta ou apresentar dúvidas e reclamações, contacte-nos
              {whatsapp && <> por WhatsApp, <SalesContactLink href={whatsapp.href} placement="terms" style={{ whiteSpace: "nowrap", ...linkStyle }}>{whatsapp.label}</SalesContactLink></>}
              {whatsapp && email && ", ou"}
              {email && <> por e-mail para <a href={`mailto:${email}`} style={linkStyle}>{email}</a></>}
              {!whatsapp && !email && " através dos contactos que lhe indicámos"}.
            </p>
          </section>

        </div>
      </main>
    </>
  );
}
