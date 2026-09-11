export interface RecommendationCategory {
  id: string;
  label: string;
  description: string;
  icon: string;
  templates: string[];
}

export const RECOMMENDATIONS_BY_TYPE: Record<string, RecommendationCategory[]> = {
  NOT_SENT: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Mensagens com tom de respeito e sofisticação, ideal para casamentos clássicos.",
      templates: [
        "Olá *{{nome}}*, temos a honra de vos convidar para o nosso casamento. A vossa presença será muito especial para nós. Por favor, confirmem a vossa presença através do link: {{link}}",
        "Prezado(a) *{{nome}}*, é com grande alegria que o(a) convidamos para celebrar a nossa união matrimonial. Encontrará todos os detalhes e o RSVP no link: {{link}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagens informais, calorosas e amigáveis, perfeitas para amigos e familiares próximos.",
      templates: [
        "Olá *{{nome}}*! O nosso grande dia está a chegar e não faria sentido sem ti. Contamos contigo? Confirma tudo aqui: {{link}}",
        "Oi *{{nome}}*! Vamos casar e tu és convidado de honra! Prepara a roupa de festa e confirma a tua presença neste link: {{link}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Mensagens animadas, expressivas e cheias de energia positiva e emojis.",
      templates: [
        "Olá *{{nome}}*! 🎉 O nosso casamento está a chegar e queremos muito celebrar contigo! 🥳 Confirma a tua presença e vê os detalhes aqui: {{link}} 💖",
        "Oi *{{nome}}*! 💍✨ Chegou a hora de dar o nó! Queremos festejar muito contigo. 🥂 Clica no link para confirmares a tua presença: {{link}} 🎈",
      ],
    },
    {
      id: "romantico",
      label: "Romântico",
      icon: "💕",
      description: "Mensagens focadas na história de amor, poesia e na beleza do compromisso.",
      templates: [
        "Olá *{{nome}}*. O amor é um caminho que decidimos trilhar juntos. Queremos que faças parte deste início. Confirma a tua presença: {{link}}",
        "Querido(a) *{{nome}}*, duas vidas, um só caminho guiado pelo amor. Convidamos-te a testemunhar a nossa promessa de união. RSVP no link: {{link}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagens minimalistas e diretas ao ponto, ideais para mensagens rápidas.",
      templates: [
        "Olá *{{nome}}*, o nosso convite de casamento está pronto! Confirma a tua presença no link: {{link}}",
        "Olá *{{nome}}*! Vamos casar! Clica no link para veres os detalhes e confirmares presença: {{link}}",
      ],
    },
  ],
  NUDGE: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Lembrete polido e respeitoso para confirmar a presença.",
      templates: [
        "Olá *{{nome}}*, esperamos que esteja bem. Gostaríamos de lembrar gentilmente que a data limite para confirmar a presença no nosso casamento está a aproximar-se. Por favor, efetue o RSVP no link: {{link}}",
        "Estimado(a) *{{nome}}*, solicitamos a vossa gentileza de confirmar a presença no nosso casamento até à data indicada. Os detalhes e RSVP encontram-se no link: {{link}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Lembrete leve e amigável para os seus convidados mais próximos.",
      templates: [
        "Olá *{{nome}}*! Só para lembrar que precisamos de saber se vens ao nosso casamento para fechar a lista com os fornecedores. Dá-nos uma ajuda e confirma no link: {{link}}",
        "Oi *{{nome}}*! Tudo bem? Não te esqueças de confirmar a tua presença no nosso casamento! Clica no link para o RSVP rápido: {{link}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Lembrete engraçado e cheio de emojis para chamar a atenção.",
      templates: [
        "Olá *{{nome}}*! ⏰ Passando rápido para lembrar de confirmar a presença no nosso casamento! Não queremos que fiques fora desta festa! 🥳 RSVP aqui: {{link}} 💖",
        "Oi *{{nome}}*! 💍 O tempo está a voar! ⏳ Confirma a tua presença no link para podermos reservar o teu lugar na pista de dança! 🥂💃 {{link}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Lembrete curto e rápido.",
      templates: [
        "Olá *{{nome}}*, não te esqueças de confirmar a presença no nosso casamento. RSVP aqui: {{link}}",
        "Lembrete amigável: confirma a tua presença no nosso casamento até à data limite no link: {{link}}",
      ],
    },
  ],
  CONFIRMED: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Agradecimento e partilha de informações formais sobre as mesas ou preparativos.",
      templates: [
        "Prezado(a) *{{nome}}*, agradecemos sinceramente a confirmação da vossa presença. Partilhamos o link com o mapa de mesas e informações adicionais do evento: {{link}}",
        "Olá *{{nome}}*, muito obrigado por confirmar a presença. Pode aceder aos detalhes organizativos e ao plano de mesas através do link: {{link}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagem animada agradecendo a presença confirmada.",
      templates: [
        "Olá *{{nome}}*! Que bom saber que vais estar connosco no nosso grande dia! Fica atento às novidades e vê a tua mesa no link: {{link}}",
        "Oi *{{nome}}*! Presença confirmada! Obrigado por fazeres parte disto. Vê os detalhes e o mapa de mesas aqui: {{link}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Comemoração alegre com emojis pela presença confirmada.",
      templates: [
        "Eba, *{{nome}}* confirmado! 🎉💃 Mal podemos esperar para celebrar contigo! 🥳 Dá uma vista de olhos no link para veres a tua mesa: {{link}} 🥂✨",
        "Oi *{{nome}}*! 😍 Presença confirmadíssima! Preparem os sorrisos e o calçado confortável. 🍾 Vê os detalhes atualizados no link: {{link}} 🎈",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagem curta de agradecimento.",
      templates: [
        "Olá *{{nome}}*, obrigado por confirmares presença! Acede ao link para veres o mapa de mesas: {{link}}",
        "Presença confirmada! Obrigado *{{nome}}*. Acede ao link para novidades do casamento: {{link}}",
      ],
    },
  ],
};
