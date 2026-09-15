export interface RecommendationCategory {
  id: string;
  label: string;
  description: string;
  icon: string;
  templates: string[];
}

/**
 * Keyed by which template field is being edited (not by list filter) —
 * editing "the" template is always unambiguous, regardless of which guest
 * bucket happens to be showing in the Messages tab.
 *
 * Every template here addresses the guest in the singular (matching the one
 * {{nome}} it's personalized with) and signs off with {{casal}} — the
 * invitation's own "{{casal}} & {{casal}}" reads oddly, so this placeholder
 * is always the couple's names, never the guest's.
 */
export const RECOMMENDATIONS_BY_TYPE: Record<string, RecommendationCategory[]> = {
  waTemplate: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Mensagens com tom de respeito e sofisticação, ideal para casamentos clássicos.",
      templates: [
        "Estimado(a) *{{nome}}*, é com grande alegria que o(a) convidamos para o nosso casamento. Confirme a sua presença aqui: {{link}}\n\nCom afeto, {{casal}}",
        "Prezado(a) *{{nome}}*, teríamos a honra da sua presença no nosso casamento. Detalhes e confirmação no link: {{link}}\n\n{{casal}}",
        "Estimado(a) *{{nome}}*, convidamo-lo(a) a partilhar este momento especial connosco. Agradecemos a confirmação através do link: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagens informais, calorosas e amigáveis, perfeitas para amigos e familiares próximos.",
      templates: [
        "Olá *{{nome}}*! Vamos casar e não seria a mesma festa sem ti 💛 Confirma a tua presença aqui: {{link}}\n\n{{casal}}",
        "Oi *{{nome}}*! O grande dia está a chegar e queremos-te lá! Confirma presença neste link: {{link}}\n\n{{casal}}",
        "Olá *{{nome}}*! Preparámos um convite especial para ti — vê os detalhes e confirma presença aqui: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Mensagens animadas, expressivas e cheias de energia positiva e emojis.",
      templates: [
        "Ei *{{nome}}*! 🎉 Vamos casar e a festa só fica completa contigo! 🥳 Confirma já: {{link}} 💖\n\n{{casal}}",
        "Oi *{{nome}}*! 💍✨ Prepara a roupa boa, vamos dar o nó! Confirma presença aqui: {{link}} 🥂\n\n{{casal}}",
        "Olá *{{nome}}*! 🎊 Já reservámos um lugar especial para ti na nossa festa! Confirma no link: {{link}} 💃\n\n{{casal}}",
      ],
    },
    {
      id: "romantico",
      label: "Romântico",
      icon: "💕",
      description: "Mensagens focadas na história de amor, poesia e na beleza do compromisso.",
      templates: [
        "Querido(a) *{{nome}}*, decidimos seguir juntos o mesmo caminho e sonhamos ter-te a testemunhar este começo 💕 Confirma aqui: {{link}}\n\n{{casal}}",
        "Querido(a) *{{nome}}*, o amor uniu-nos e agora queremos celebrar essa promessa contigo. RSVP no link: {{link}}\n\n{{casal}}",
        "Querido(a) *{{nome}}*, a nossa história fica ainda mais bonita com a tua presença nela. Confirma aqui: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagens minimalistas e diretas ao ponto, ideais para mensagens rápidas.",
      templates: [
        "Olá *{{nome}}*! Vamos casar 💍 Confirma presença aqui: {{link}}\n\n{{casal}}",
        "Oi *{{nome}}*, o convite já está pronto! Confirma aqui: {{link}}\n\n{{casal}}",
        "*{{nome}}*, contamos contigo! Detalhes e RSVP: {{link}}\n\n{{casal}}",
      ],
    },
  ],
  nudgeTemplate: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Lembrete polido e respeitoso para confirmar a presença.",
      templates: [
        "Olá *{{nome}}*, o prazo para confirmar presença no nosso casamento está a aproximar-se. Agradecemos que confirme através do link: {{link}}\n\n{{casal}}",
        "Estimado(a) *{{nome}}*, ainda não recebemos a sua confirmação. Pedimos que confirme a presença até à data indicada: {{link}}\n\n{{casal}}",
        "Olá *{{nome}}*, para finalizarmos os preparativos precisamos da sua confirmação. Agradecemos o RSVP aqui: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Lembrete leve e amigável para os seus convidados mais próximos.",
      templates: [
        "Olá *{{nome}}*! Só a lembrar — ainda precisamos de saber se vens 😊 Confirma aqui: {{link}}\n\n{{casal}}",
        "Oi *{{nome}}*! Falta pouco e ainda não confirmaste — é rapidinho, promete! {{link}}\n\n{{casal}}",
        "Olá *{{nome}}*! Estamos a fechar a lista e queremos garantir o teu lugar. Confirma aqui: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Lembrete engraçado e cheio de emojis para chamar a atenção.",
      templates: [
        "Ei *{{nome}}*! ⏰ O tempo voa e ainda não confirmaste! Garante já o teu lugar na pista de dança 💃 {{link}}\n\n{{casal}}",
        "Oi *{{nome}}*! 🥳 Falta pouco para a festa e queremos-te lá! Confirma antes que o prazo acabe: {{link}}\n\n{{casal}}",
        "*{{nome}}*, psst! 👀 Ainda estamos à tua espera na lista de confirmados! Clica aqui: {{link}} 🎈\n\n{{casal}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Lembrete curto e rápido.",
      templates: [
        "Olá *{{nome}}*, ainda falta confirmares presença! RSVP aqui: {{link}}\n\n{{casal}}",
        "Lembrete rápido, *{{nome}}*: confirma presença antes do prazo terminar. {{link}}\n\n{{casal}}",
        "*{{nome}}*, falta a tua confirmação! {{link}}\n\n{{casal}}",
      ],
    },
  ],
  infoTemplate: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Agradecimento e partilha de informações formais sobre as mesas ou preparativos.",
      templates: [
        "Prezado(a) *{{nome}}*, agradecemos a confirmação da sua presença. Pode consultar o mapa de mesas e outras informações aqui: {{link}}\n\n{{casal}}",
        "Olá *{{nome}}*, muito obrigado por confirmar. Os detalhes finais do evento estão disponíveis no link: {{link}}\n\n{{casal}}",
        "Estimado(a) *{{nome}}*, é com prazer que confirmamos a sua presença na nossa lista. Mais informações aqui: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagem animada agradecendo a presença confirmada.",
      templates: [
        "Olá *{{nome}}*! Que alegria ter-te confirmado 🎉 Já podes ver a tua mesa aqui: {{link}}\n\n{{casal}}",
        "Oi *{{nome}}*! Presença confirmada, boa! Vê os detalhes e novidades aqui: {{link}}\n\n{{casal}}",
        "Olá *{{nome}}*! Ainda bem que vens! Fica a par de tudo por aqui: {{link}}\n\n{{casal}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Comemoração alegre com emojis pela presença confirmada.",
      templates: [
        "Eba, *{{nome}}* confirmado! 🎉💃 Vê a tua mesa e prepara o sorriso: {{link}} 🥂\n\n{{casal}}",
        "Oi *{{nome}}*! 😍 Presença confirmadíssima! Detalhes e mapa de mesas aqui: {{link}} 🎈\n\n{{casal}}",
        "*{{nome}}*, vamos festejar! 🎊 A tua mesa já está à espera: {{link}} 💖\n\n{{casal}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagem curta de agradecimento.",
      templates: [
        "Olá *{{nome}}*, obrigado por confirmares! Mapa de mesas aqui: {{link}}\n\n{{casal}}",
        "Confirmado! Obrigado, *{{nome}}*. Detalhes aqui: {{link}}\n\n{{casal}}",
        "*{{nome}}*, presença confirmada 🎉 Novidades aqui: {{link}}\n\n{{casal}}",
      ],
    },
  ],
};
