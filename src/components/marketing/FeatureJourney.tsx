import { Check, Copy, Minus, Plus, Sparkles, MessagesSquare, CalendarDays, PartyPopper } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import { formatDate, getPartySizeText } from "@/lib/date-utils";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

/**
 * The landing page's "what's included", told from the guest's side first:
 * the invitation opened on a phone, the answer, their table and the gift
 * list, then the couple's dashboard, the one picture of it. Each picture is a
 * small static copy of the real screen, drawn from the demo-marfim invitation
 * (its photo, names, programme and accounts) and the app's own labels, in the
 * Marfim template's colours; then everything else in one short list. The
 * pictures are sample data, hidden from screen readers: the text beside each
 * one says the same.
 */

const DEMO = DEMO_INVITATIONS["demo-marfim"];
const MARFIM = getTemplate("marfim");

const STEPS = [
  {
    title: "Abrem o convite no telemóvel",
    desc: "Cada convidado recebe o seu link pessoal, com o nome dele, e o convite abre no navegador, sem aplicação nem palavra-passe: as vossas fotografias, o programa e a contagem para o dia.",
    points: ["Um código no link impede que outros o abram", "Cada momento do programa com o seu mapa"],
    visual: <InviteVisual />,
  },
  {
    title: "Respondem num toque",
    desc: "Pelos botões da mensagem ou no próprio convite. Quem confirma recebe de volta um cartão de confirmação personalizado.",
    points: ["Quantos vêm e o nome dos acompanhantes", "Lembrete automático a quem não respondeu"],
    visual: <RsvpVisual />,
  },
  {
    title: "Veem a sua mesa e a lista de presentes",
    desc: "Quando decidirem revelar, cada convidado vê a sua mesa no próprio convite. A lista de presentes mostra a loja e as vossas contas M-Pesa, e-Mola ou mKesh.",
    points: ["A mesa só aparece no dia que escolherem", "O número da conta copia-se num toque"],
    visual: <TableGiftVisual />,
  },
  {
    title: "E vocês acompanham tudo no painel",
    desc: "Enviem o convite por WhatsApp, um a um ou a todos de uma vez, pelo número do Vitana.rsvp. Vejam quem abriu, quem confirmou e quantos vêm, e organizem as mesas.",
    points: ["A lista de convidados importada de uma folha de Excel ou CSV", "A lista para imprimir, com todos os nomes"],
    visual: <SendVisual />,
  },
];

const MORE = [
  { icon: Sparkles, title: "Modelos, efeitos e música", desc: "Adaptados ao telemóvel, com música de fundo, pétalas ou confetes, selo de cera e contagem decrescente." },
  { icon: MessagesSquare, title: "Mural de felicitações", desc: "Os convidados deixam mensagens, que podem ser aprovadas por vocês antes de serem publicadas." },
  { icon: CalendarDays, title: "Mais do que um dia", desc: "Um convite para cada dia, por exemplo «Sábado» e «Domingo», cada um com o seu programa e lista." },
  { icon: PartyPopper, title: "Também para aniversários", desc: "Modelos e textos próprios: o nome e a idade de quem faz anos, quem convida e o parentesco." },
];

export default function FeatureJourney() {
  return (
    <>
      <div className="journey">
        {STEPS.map((step) => (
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

/** The invitation as it opens on a phone: the cover photo, the names, the
 * date and the programme timeline, in the template's fonts and colours. */
function InviteVisual() {
  const c = MARFIM.colors;
  const serif = `'${MARFIM.fonts.heading}', serif`;
  return (
    <div className="invite-mock" style={{ background: c.bg, color: c.text }}>
      {/* A plain img: the demo photo is on another host, which next/image would need configured. */}
      <img className="invite-mock-photo" src={DEMO.splashImage} alt="" width={800} height={600} loading="lazy" decoding="async" />
      <div className="invite-mock-body">
        <p className="invite-mock-welcome" style={{ color: c.muted }}>{DEMO.welcomeText} {DEMO.eventTitle}</p>
        <p className="invite-mock-names" style={{ fontFamily: serif }}>{formatCoupleFirstNames(DEMO)}</p>
        <p className="invite-mock-date" style={{ color: c.primary }}>{formatDate(DEMO.eventDate)} · {DEMO.location}</p>
        <ol className="invite-mock-programme" style={{ borderColor: `${c.primary}40` }}>
          {(DEMO.programItems ?? []).map((m) => (
            <li key={m.id}>
              <span className="invite-mock-dot" style={{ background: c.primary }} />
              <b style={{ color: c.primary }}>{m.time}</b> {m.title}
              <small style={{ color: c.muted }}>{m.location}</small>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The guest's table once revealed (SeatingRevealButton's wording) and the
 * gift list's account card, as the invitation draws them. */
function TableGiftVisual() {
  const c = MARFIM.colors;
  const serif = `'${MARFIM.fonts.heading}', serif`;
  const account = (DEMO.registryAccounts ?? [])[0];
  return (
    <div className="table-gift-mock" style={{ background: c.bg, color: c.text }}>
      <div className="table-gift-card" style={{ background: c.card, borderColor: `${c.primary}25` }}>
        <p className="table-gift-title" style={{ fontFamily: serif }}>Lugar Reservado!</p>
        <p style={{ color: c.muted }}>Olá Ana Silva, temos um lugar especial para si na:</p>
        <p className="table-gift-table" style={{ color: c.primary, background: `${c.primary}10` }}>Mesa 4</p>
      </div>
      {account && (
        <div className="table-gift-card is-account" style={{ background: c.card, borderColor: `${c.primary}25` }}>
          <span className="table-gift-kind" style={{ color: c.primary }}>M-Pesa</span>
          <b>{account.accountNumber}</b>
          <small style={{ color: c.muted }}>{account.accountHolder}</small>
          <Copy size={15} className="table-gift-copy" style={{ color: c.primary }} />
        </div>
      )}
    </div>
  );
}
