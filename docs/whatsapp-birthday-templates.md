# Modelos de WhatsApp do aniversário

Os cinco modelos que um convite de aniversário envia, para submeter no WhatsApp Manager
(Gestor de WhatsApp › Modelos de mensagem › Criar modelo), no mesmo número dos modelos do casamento.

Gerado de `TEMPLATE_BODIES` em `src/lib/whatsapp-templates.ts`: o nome, as variáveis e o texto
têm de ficar **exatamente** assim, ou o Meta recusa o envio.

Para todos:
- **Categoria:** Utilidade
- **Idioma:** Português (Portugal), `pt_PT`
- **Tipo de variável:** Nome (variáveis com nome, como `{{nome}}`)
- **`{{quem_convida}}`** (convite): quem convida, já com o verbo certo: «Luísa e Benjamim têm», «Luísa tem».
  O `{{festa}}` do convite diz o parentesco, se escolhido: «1.º aniversário do seu filho Elon Chambule»,
  «40.º aniversário do seu marido Benjamim», ou «seu 40.º aniversário» quando quem faz anos é quem convida.
- **`{{anfitrioes}}`** (lembrete e agradecimento): quem convida, já com o "de" que a frase pede,
  a partir de "Quem convida" no convite ("Os pais da Ayla" → "dos pais da Ayla"); sem ele, "da família da Ayla".
- **Rodapé:** `Enviado pela Vitana.rsvp` (texto fixo, sem variáveis; a app não o envia, o Meta junta-o)
- **Ordem dos botões:** como abaixo. As respostas rápidas vêm antes do botão de URL. O texto
  dos botões pode ser outro (o mesmo dos modelos do casamento, por exemplo): a app só conta com a ordem.

A mensagem com a mesa e os detalhes do dia é o `vitana_informacao_convidado` que já está aprovado
para o casamento: o texto dela vem numa variável, por isso não precisa de um modelo novo.
Um aniversário não tem mensagem de lista de presentes.

O botão "Ver convite" aponta para `https://vitana.rsvp/{{1}}` na app partilhada (docs/SHARED-APP.md):
a app preenche `{{1}}` com `{cliente}/{evento}/{convidado}`. Numa instância própria de um casal, é o
endereço dessa instância.

Enquanto um modelo não estiver aprovado, o envio dele falha e o convidado aparece em
Mensagens › Falhou, para reenviar depois.

## `vitana_convite_aniversario_2`

O convite, a quem ainda não o recebeu.

Substitui o `vitana_convite_aniversario`, que dizia «no dia sábado, 6 de…». É um modelo **novo**, não uma
edição do antigo: submeta-o e espere que o Meta o aprove **antes** de publicar esta versão da app. Até lá, a
versão anterior continua a enviar pelo antigo, que pode ser apagado depois.

O `{{data}}` deste modelo já traz o «no» ou «na»: «no sábado, dia 6 de…», «na sexta-feira, dia 5 de…».

- **Cabeçalho:** Imagem (o convite do convidado, 1200×628)
- **Botões:**
  - Resposta rápida: Confirmar presença
  - Resposta rápida: Não poderei ir
  - URL dinâmico: Ver convite → https://vitana.rsvp/{{1}}

**Corpo:**

```
Olá {{nome}},

{{quem_convida}} o prazer de o(a) convidar para o {{festa}}, {{data}}. Este convite é válido para {{pessoas}}.

Programa (o link indica a localização): {{programa}}

Agradecemos que confirme a sua presença até {{prazo}}, através dos botões abaixo.

Com carinho.
```

**Exemplos das variáveis** (o Meta pede um para cada):

- `{{nome}}`: Rui
- `{{quem_convida}}`: Luísa e Benjamim têm
- `{{festa}}`: 1.º aniversário do seu filho Elon Chambule
- `{{data}}`: no domingo, dia 20 de dezembro de 2026
- `{{pessoas}}`: 2 pessoas
- `{{programa}}`: 15:00 · Festa: https://www.google.com/maps/search/?api=1&query=Jardim
- `{{prazo}}`: 19 de dezembro
- URL `{{1}}`: ayla/aniversario-da-ayla/rui-abcdefgh

## `vitana_lembrete_aniversario`

O lembrete, a quem já o recebeu e ainda não respondeu.

- **Cabeçalho:** Nenhum
- **Botões:**
  - Resposta rápida: Confirmar presença
  - Resposta rápida: Não poderei ir
  - URL dinâmico: Ver convite → https://vitana.rsvp/{{1}}

**Corpo:**

```
Olá {{nome}},

Ainda não recebemos a sua resposta ao convite {{anfitrioes}} para o {{festa}}, no dia {{data}}.

Agradecemos que confirme a sua presença até {{prazo}}, através dos botões abaixo.

No seu convite pessoal encontra o programa e a localização da festa.

Com carinho.
```

**Exemplos das variáveis** (o Meta pede um para cada):

- `{{nome}}`: Rui
- `{{festa}}`: 1.º aniversário da Ayla
- `{{anfitrioes}}`: dos pais da Ayla
- `{{data}}`: domingo, 20 de dezembro de 2026
- `{{prazo}}`: 19 de dezembro
- URL `{{1}}`: ayla/aniversario-da-ayla/rui-abcdefgh

## `vitana_confirmacao_aniversario`

A resposta a quem confirma.

- **Cabeçalho:** Imagem (o cartão de confirmação, 1200×628)
- **Botões:**
  - URL dinâmico: Ver convite → https://vitana.rsvp/{{1}}

**Corpo:**

```
Olá {{nome}},

Confirmamos a sua presença no {{festa}}, no dia {{data}}. A sua confirmação é válida para {{pessoas}}.

Obrigado pela sua resposta! Junto enviamos o seu cartão de confirmação. No seu convite, disponível no botão abaixo, encontra o programa e a localização da festa.

Até breve!
```

**Exemplos das variáveis** (o Meta pede um para cada):

- `{{nome}}`: Rui
- `{{festa}}`: 1.º aniversário da Ayla
- `{{data}}`: domingo, 20 de dezembro de 2026
- `{{pessoas}}`: 2 pessoas
- URL `{{1}}`: ayla/aniversario-da-ayla/rui-abcdefgh

## `vitana_recusa_aniversario`

A resposta a quem não pode ir.

- **Cabeçalho:** Nenhum
- **Botões:**
  - URL dinâmico: Ver convite → https://vitana.rsvp/{{1}}

**Corpo:**

```
Olá {{nome}},

Recebemos a sua resposta ao convite para o {{festa}}, no dia {{data}}. Temos pena que não possa vir e agradecemos que nos tenha avisado.

Se a sua disponibilidade mudar, poderá atualizar a resposta até {{prazo}}, através do seu convite, disponível no botão abaixo.

Com carinho.
```

**Exemplos das variáveis** (o Meta pede um para cada):

- `{{nome}}`: Rui
- `{{festa}}`: 1.º aniversário da Ayla
- `{{data}}`: domingo, 20 de dezembro de 2026
- `{{prazo}}`: 19 de dezembro
- URL `{{1}}`: ayla/aniversario-da-ayla/rui-abcdefgh

## `vitana_agradecimento_aniversario`

O agradecimento, depois da festa, a quem confirmou.

- **Cabeçalho:** Nenhum
- **Botões:**
  - URL dinâmico: Ver convite → https://vitana.rsvp/{{1}}

**Corpo:**

```
Olá {{nome}},

Em nome {{anfitrioes}}, muito obrigado por ter vindo ao {{festa}}, no dia {{data}}.

Foi uma alegria celebrar este dia consigo. O seu carinho tornou-o ainda mais especial.

Com carinho e gratidão.
```

**Exemplos das variáveis** (o Meta pede um para cada):

- `{{nome}}`: Rui
- `{{festa}}`: 1.º aniversário da Ayla
- `{{anfitrioes}}`: dos pais da Ayla
- `{{data}}`: domingo, 20 de dezembro de 2026
- URL `{{1}}`: ayla/aniversario-da-ayla/rui-abcdefgh
