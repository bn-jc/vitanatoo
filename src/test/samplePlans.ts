import type { PlanFields } from "@/lib/plans";

/** Plans of every kind for tests: by type of event, with no people limit, priced "from". */
export const SAMPLE_PLANS: PlanFields[] = [
  {
    name: "Aniversário", audience: "Até 60 convidados", price: 1500, priceMax: null, priceFrom: false,
    guestLimit: 60, invitationLimit: 1, eventType: "birthday", highlighted: false, isPublic: true, position: 0,
    features: ["Convite com o modelo Festa ou Noite de Festa", "Confirmações por WhatsApp", "Lista de convidados e mesas"].join("\n"),
  },
  {
    name: "Aniversário Grande", audience: "Até 150 convidados", price: 2500, priceMax: null, priceFrom: false,
    guestLimit: 150, invitationLimit: 1, eventType: "birthday", highlighted: false, isPublic: true, position: 1,
    features: ["Convite com o modelo Festa ou Noite de Festa", "Confirmações por WhatsApp", "Lista de convidados e mesas"].join("\n"),
  },
  {
    name: "Casamento Essencial", audience: "Até 120 convidados, o casal configura", price: 4000, priceMax: null, priceFrom: false,
    guestLimit: 120, invitationLimit: 1, eventType: "wedding", highlighted: false, isPublic: true, position: 2,
    features: ["Convite personalizado por convidado", "Confirmações e lembretes automáticos", "Mesas, mural e lista de presentes"].join("\n"),
  },
  {
    name: "Casamento Completo", audience: "Até 300 convidados", price: 7500, priceMax: null, priceFrom: false,
    guestLimit: 300, invitationLimit: 2, eventType: "wedding", highlighted: true, isPublic: true, position: 3,
    features: ["Tudo do Essencial", "Mais convites (ex.: sábado e domingo)", "Agradecimento depois da festa"].join("\n"),
  },
  {
    name: "Casamento Premium", audience: "Sem limite, nós configuramos", price: 12000, priceMax: null, priceFrom: true,
    guestLimit: null, invitationLimit: null, eventType: "wedding", highlighted: false, isPublic: true, position: 4,
    features: ["Nós importamos a lista e escolhemos o modelo", "Cartões para imprimir (PNG e PDF)", "Apoio direto até ao dia"].join("\n"),
  },
];
