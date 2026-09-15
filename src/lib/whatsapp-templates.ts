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
 */
export const RECOMMENDATIONS_BY_TYPE: Record<string, RecommendationCategory[]> = {
  waTemplate: [
    {
      id: "formal",
      label: "Formal",
      icon: "👔",
      description: "Mensagens com tom de respeito e sofisticação, ideal para casamentos clássicos.",
      templates: [
        "Estimado(a) *{{nome}}*, temos o prazer de o(a) convidar para o nosso casamento. Seria uma honra tê-lo(a) presente. Agradecemos a confirmação da sua presença através do link: {{link}}",
        "Prezado(a) *{{nome}}*, é com grande alegria que o(a) convidamos para celebrar a nossa união matrimonial. Todos os detalhes do evento e o formulário de RSVP encontram-se disponíveis no link: {{link}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagens informais, calorosas e amigáveis, perfeitas para amigos e familiares próximos.",
      templates: [
        "Olá *{{nome}}*! O nosso grande dia está quase aí e simplesmente não seria a mesma coisa sem ti por perto. Contamos contigo? Confirma tudo por aqui: {{link}}",
        "Oi *{{nome}}*! Vamos casar e queremos-te lá, sem falta! Já podes preparar a roupa de festa — confirma a tua presença neste link: {{link}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Mensagens animadas, expressivas e cheias de energia positiva e emojis.",
      templates: [
        "Ei *{{nome}}*! 🎉 O nosso casamento está a chegar e queremos mesmo celebrar contigo! 🥳 Confirma a tua presença e vê todos os detalhes aqui: {{link}} 💖",
        "Oi *{{nome}}*! 💍✨ Vamos dar o nó e a festa não é a mesma sem ti! 🥂 Toca no link para confirmares presença: {{link}} 🎈",
      ],
    },
    {
      id: "romantico",
      label: "Romântico",
      icon: "💕",
      description: "Mensagens focadas na história de amor, poesia e na beleza do compromisso.",
      templates: [
        "Querido(a) *{{nome}}*, o amor é um caminho que decidimos trilhar juntos — e sonhamos tê-lo(a) a testemunhar este novo começo. Confirma a tua presença aqui: {{link}}",
        "Querido(a) *{{nome}}*, duas vidas passam agora a seguir um só caminho, guiado pelo amor. Vimos convidar-te a celebrar esta promessa de união connosco. RSVP no link: {{link}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagens minimalistas e diretas ao ponto, ideais para mensagens rápidas.",
      templates: [
        "Olá *{{nome}}*, o nosso convite de casamento já está pronto! Confirma a tua presença aqui: {{link}}",
        "Olá *{{nome}}*! Vamos casar 💍 Vê os detalhes e confirma presença no link: {{link}}",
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
        "Olá *{{nome}}*, esperamos que esteja tudo bem consigo. Vimos apenas recordar, com todo o gentileza, que o prazo para confirmar presença no nosso casamento se aproxima. Agradecemos que efetue o RSVP no link: {{link}}",
        "Estimado(a) *{{nome}}*, solicitamos a sua gentileza em confirmar a presença no nosso casamento até à data indicada, para que possamos ultimar os preparativos. Detalhes e RSVP no link: {{link}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Lembrete leve e amigável para os seus convidados mais próximos.",
      templates: [
        "Olá *{{nome}}*! Só a passar rapidinho — ainda precisamos de saber se vens, para fechar a lista com os fornecedores. Ajuda-nos e confirma aqui: {{link}}",
        "Oi *{{nome}}*! Tudo bem? Não te esqueças de confirmar a tua presença no nosso casamento — é rapidinho! Clica aqui para o RSVP: {{link}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Lembrete engraçado e cheio de emojis para chamar a atenção.",
      templates: [
        "Ei *{{nome}}*! ⏰ Só a lembrar-te de confirmares a presença no nosso casamento! Não podes faltar a esta festa! 🥳 RSVP aqui: {{link}} 💖",
        "Oi *{{nome}}*! 💍 O tempo voa! ⏳ Confirma já a tua presença para garantirmos o teu lugar na pista de dança! 🥂💃 {{link}}",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Lembrete curto e rápido.",
      templates: [
        "Olá *{{nome}}*, ainda não te esqueças de confirmar presença no nosso casamento! RSVP aqui: {{link}}",
        "Lembrete rápido: confirma a tua presença no nosso casamento antes do prazo terminar. Link: {{link}}",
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
        "Prezado(a) *{{nome}}*, agradecemos sinceramente a confirmação da sua presença. Poderá consultar o mapa de mesas e outras informações do evento através do link: {{link}}",
        "Olá *{{nome}}*, muito obrigado por confirmar a sua presença. Os detalhes organizativos e o plano de mesas estão disponíveis no link: {{link}}",
      ],
    },
    {
      id: "casual",
      label: "Descontraído",
      icon: "😊",
      description: "Mensagem animada agradecendo a presença confirmada.",
      templates: [
        "Olá *{{nome}}*! Que alegria saber que vais estar connosco no nosso grande dia! Fica atento às novidades e já podes ver a tua mesa aqui: {{link}}",
        "Oi *{{nome}}*! Presença confirmada, boa! Obrigado por fazeres parte disto — vê os detalhes e o mapa de mesas aqui: {{link}}",
      ],
    },
    {
      id: "divertido",
      label: "Com Emojis",
      icon: "🎉",
      description: "Comemoração alegre com emojis pela presença confirmada.",
      templates: [
        "Eba, *{{nome}}* confirmado! 🎉💃 Mal podemos esperar para celebrar contigo! 🥳 Vê a tua mesa e todos os detalhes aqui: {{link}} 🥂✨",
        "Oi *{{nome}}*! 😍 Presença confirmadíssima! Já podes preparar o sorriso e o calçado confortável. 🍾 Detalhes atualizados aqui: {{link}} 🎈",
      ],
    },
    {
      id: "curto",
      label: "Curto/Direto",
      icon: "⚡",
      description: "Mensagem curta de agradecimento.",
      templates: [
        "Olá *{{nome}}*, obrigado por confirmares presença! Vê o mapa de mesas aqui: {{link}}",
        "Presença confirmada! Obrigado, *{{nome}}*. Novidades do casamento aqui: {{link}}",
      ],
    },
  ],
};
