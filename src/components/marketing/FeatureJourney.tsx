import { Check, Minus, Plus, Sparkles, Gift, MessagesSquare, CalendarDays, PartyPopper } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { getPartySizeText } from "@/lib/date-utils";
import { countPeople, headcountStats } from "@/lib/guests/headcount";

/**
 * The landing page's "what's included": the guests' journey in three steps
 * (sent, answered, counted and seated), each beside a picture of the product
 * doing it, built from the app's own labels and helpers (the Messages tab's
 * lists, the invitation's RSVP form, the guest list's headcount tiles), then
 * everything else in one short list. The pictures are sample data, hidden
 * from screen readers: the text beside each one says the same.
 */

// `sharedNumber`: the shared app (platform), where every customer sends from
// the Vitana number rather than their own (docs/SHARED-APP.md).
const steps = (sharedNumber: boolean) => [
  {
    title: sharedNumber ? "Enviem por WhatsApp a partir do painel" : "Enviem por WhatsApp, do vosso número",
    desc: `Um a um ou a todos de uma vez${sharedNumber ? ", pelo número do Vitana.rsvp" : ", a partir do painel"}, com registo de quem já foi contactado. Cada convidado recebe o seu link pessoal, com o nome dele e um código que impede que outros o abram.`,
    points: ["O convite em imagem, com o nome de cada convidado", "Quem abriu e quem ainda não respondeu"],
    visual: <SendVisual />,
  },
  {
    title: "Os convidados respondem num toque",
    desc: "Pelos botões da mensagem ou no próprio convite, no telemóvel, sem conta, aplicação ou palavra-passe. Quem confirma recebe de volta um cartão de confirmação personalizado.",
    points: ["Quantos vêm e o nome dos acompanhantes", "Lembrete automático a quem não respondeu"],
    visual: <RsvpVisual />,
  },
  {
    title: "Vejam quem vem e onde se senta",
    desc: "Importem a lista de uma folha de Excel ou CSV, organizem por grupos e famílias e acompanhem as confirmações. Quando decidirem revelar, cada convidado vê a sua mesa no próprio convite.",
    points: ["Capacidade configurável por mesa", "A lista para imprimir, com todos os nomes"],
    visual: <SeatingVisual />,
  },
];

const MORE = [
  { icon: Sparkles, title: "Modelos, efeitos e música", desc: "Adaptados ao telemóvel, com música de fundo, pétalas ou confetes, selo de cera e contagem decrescente." },
  { icon: Gift, title: "Lista de presentes", desc: "A loja onde está a vossa lista, as contas M-Pesa, e-Mola ou mKesh para quem prefere oferecer dinheiro, e os presentes que gostariam de receber." },
  { icon: MessagesSquare, title: "Mural de felicitações", desc: "Os convidados deixam mensagens, que podem ser aprovadas por vocês antes de serem publicadas." },
  { icon: CalendarDays, title: "Mais do que um dia", desc: "Um convite para cada dia, por exemplo «Sábado» e «Domingo», cada um com o seu programa e lista." },
  { icon: PartyPopper, title: "Também para aniversários", desc: "Modelos e textos próprios: o nome e a idade de quem faz anos, quem convida e o parentesco." },
];

export default function FeatureJourney({ sharedNumber = false }: { sharedNumber?: boolean }) {
  return (
    <>
      <div className="journey">
        {steps(sharedNumber).map((step) => (
          <div key={step.title} className="journey-row">
            <div className="journey-text">
              <h3 className="journey-title">{step.title}</h3>
              <p className="journey-desc">{step.desc}</p>
              <ul className="journey-points">
                {step.points.map((p) => (
                  <li key={p}><Check size={18} aria-hidden="true" />{p}</li>
                ))}
              </ul>
            </div>
            <div className="journey-visual" aria-hidden="true">{step.visual}</div>
          </div>
        ))}
      </div>
      <div className="journey-more">
        <h3 className="journey-more-title">E ainda</h3>
        <ul className="journey-more-list">
          {MORE.map((m) => (
            <li key={m.title}>
              <m.icon size={20} aria-hidden="true" className="journey-more-icon" />
              <div>
                <p className="journey-more-name">{m.title}</p>
                <p className="journey-more-desc">{m.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** The frame every picture sits in: the dashboard's card, with its page title. */
function AppFrame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="app-frame">
      <div className="app-frame-head">
        <span className="app-frame-title">{title}</span>
        <span className="app-frame-event">Tomás &amp; Helena</span>
      </div>
      <div className="app-frame-body">{children}</div>
    </div>
  );
}

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

/** The Messages tab: its lists (useMessageBuckets' labels) and a bulk send. */
function SendVisual() {
  const rows = [
    { name: "Ana Silva", note: "Família da noiva", state: "Confirmou", tone: "ok" },
    { name: "Carlos Macuácua", note: "Amigos do noivo", state: "Abriu o convite", tone: "muted" },
    { name: "Família Nhantumbo", note: "Família do noivo", state: "Convite enviado", tone: "muted" },
    { name: "Inês Tembe", note: "Colegas", state: "Por enviar", tone: "accent" },
  ] as const;
  return (
    <AppFrame title="Mensagens">
      <div className="mock-pills">
        <span className="mock-pill is-active">Por enviar <b>12</b></span>
        <span className="mock-pill">Sem resposta <b>5</b></span>
        <span className="mock-pill">Confirmados <b>31</b></span>
      </div>
      <ul className="mock-rows">
        {rows.map((r) => (
          <li key={r.name}>
            <span className="mock-avatar">{initials(r.name)}</span>
            <span className="mock-name">{r.name}<small>{r.note}</small></span>
            <span className={`mock-state mock-${r.tone}`}>{r.state}</span>
          </li>
        ))}
      </ul>
      <span className="mock-button">Enviar a 12 convidados</span>
    </AppFrame>
  );
}

/** The invitation's RSVP form, in the Marfim template's colours. */
function RsvpVisual() {
  const c = getTemplate("marfim").colors;
  const guest = { id: "sample", invitationId: "sample", name: "Ana Silva", count: 2, status: "PENDING" } as Guest;
  return (
    <div className="rsvp-mock" style={{ background: c.bg, color: c.text }}>
      <p className="rsvp-mock-title" style={{ color: c.text }}>Confirmar Presença</p>
      <p className="rsvp-mock-party" style={{ color: c.primary }}>{getPartySizeText(guest)}</p>
      <p className="rsvp-mock-label">Quantos vêm?</p>
      <div className="rsvp-mock-stepper">
        <span style={{ borderColor: `${c.primary}40`, color: c.primary }}><Minus size={16} /></span>
        <b>2 <small style={{ color: c.muted }}>de 2</small></b>
        <span style={{ borderColor: `${c.primary}40`, color: c.primary, opacity: 0.35 }}><Plus size={16} /></span>
      </div>
      <p className="rsvp-mock-label">Acompanhante</p>
      <span className="rsvp-mock-chip" style={{ borderColor: `${c.primary}40` }}>Rui Silva</span>
      <span className="rsvp-mock-btn" style={{ background: c.primary }}>Confirmar Presença</span>
      <span className="rsvp-mock-btn is-ghost" style={{ borderColor: `${c.primary}55`, color: c.text }}>Não poderei ir</span>
    </div>
  );
}

/** The guest list's headcount tiles (headcountStats) and the tables. */
function SeatingVisual() {
  const stats = headcountStats(countPeople([
    { status: "CONFIRMED", count: 86 },
    { status: "PENDING", count: 22 },
    { status: "DECLINED", count: 12 },
  ]), "Total de Pessoas");
  const tables = [
    { name: "Mesa dos Noivos", seated: 10, capacity: 10 },
    { name: "Família da noiva", seated: 8, capacity: 10 },
    { name: "Amigos do noivo", seated: 6, capacity: 8 },
  ];
  return (
    <AppFrame title="Convidados">
      <div className="mock-stats">
        {stats.map((s) => (
          <span key={s.label}><small>{s.label}</small><b style={{ color: s.color }}>{s.value}</b></span>
        ))}
      </div>
      <ul className="mock-tables">
        {tables.map((t) => (
          <li key={t.name}>
            <span className="mock-table-name">{t.name}<small>{t.seated} de {t.capacity} lugares</small></span>
            <span className="mock-bar"><span style={{ width: `${(t.seated / t.capacity) * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </AppFrame>
  );
}
