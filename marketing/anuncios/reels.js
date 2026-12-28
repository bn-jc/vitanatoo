// The problem → solution reels. Each entry of REELS is two scenes and a closing line;
// the pieces below (chat, invite, sendAll, …) draw a scene from the time t, in seconds.
const ART = "../../public/demo-art/";
const cl = (x) => Math.max(0, Math.min(1, x)), out = (x) => 1 - (1 - cl(x)) ** 4;
const TINTS = ["#f6d5dc #8a1031", "#dbe7d3 #35552a", "#d5e3f2 #234f7d", "#f5e3bd #75520c", "#e4dbf0 #553a7d"];
const INKS = ["#b3325a", "#2f6f3a", "#27629c", "#8a6209", "#6b469c"];
const hash = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
const avatar = (n, tint = TINTS[hash(n)]) => { const [a, b] = tint.split(" "); return `<span class="av" style="background:${a};color:${b}">${n[0]}</span>`; };
const el = (parent, cls, html = "") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; parent.append(e); return e; };
const pop = (e, t, at) => { e.style.opacity = t >= at ? cl((t - at) / 0.1) : 0; e.style.scale = 0.82 + 0.18 * out((t - at) / 0.28); };
const rise = (e, t, at, d = 50) => { const k = out((t - at) / 0.5); e.style.opacity = k; e.style.translate = `0 ${(1 - k) * d}px`; };
const pressed = (e, t, at) => { e.style.transform = `scale(${Math.abs(t - at) < 0.1 ? 0.955 : 1})`; };
const count = (t, a, b, n) => Math.round(n * out((t - a) / (b - a)));
const sounds = [];
const play = (kind, at, ...more) => sounds.push([kind, Math.max(0.05, at), ...more]);

/** A chat that scrolls as messages arrive. m: [at, from | "me" | "day", html, class]. Each scene's times count from its start. */
function chat(title, sub, m) {
  return (s, at0) => {
    const card = el(s, "card");
    if (title) el(card, "head", `${avatar(title, title === "Vitana.rsvp" ? "#ca1640 #fff" : undefined)}<div><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</div>`);
    const flow = el(card, title ? "flow" : "flow nohead"), room = title ? 829 : 955;
    const items = m.map(([at, who, html, cls = ""]) => {
      const kind = who === "day" ? "pill" : who === "me" ? "b me" : "b in";
      const named = who !== "day" && who !== "me" && who ? `<em style="color:${INKS[hash(who)]}">${who}</em>` : "";
      if (who !== "day") play(who === "me" ? "sent" : "received", at0 + at);
      return { at, day: who === "day", e: el(flow, `${kind} ${cls}`, named + html) };
    });
    let y = 26;
    for (const i of items) { i.y = y; i.h = i.e.offsetHeight + 18; y += i.h; i.e.style.top = `${i.y}px`; }
    return (t) => {
      const used = items.reduce((a, i) => a + i.h * out((t - i.at) / 0.35), 34), scroll = Math.max(0, used - room);
      for (const i of items) { pop(i.e, t, i.at); i.e.style.translate = `${i.day ? "-50%" : "0"} ${-scroll}px`; }
      for (const e of flow.querySelectorAll("[data-tap]")) { const k = t - e.dataset.tap; e.style.background = k > -0.05 && k < 0.45 ? "#d5ebf5" : ""; }
      for (const e of flow.querySelectorAll("mark")) e.style.background = `rgba(255,214,77,${out((t - e.dataset.at) / 0.4)})`;
    };
  };
}

const WEDDING = "Lara e Kevin têm a honra de o(a) convidar para a celebração do seu casamento, no dia 22 de maio de 2027 (sábado).";
const BIRTHDAY = "Celina e Arlindo têm o prazer de o(a) convidar para o 1.º aniversário da sua filha Kiara, no dia 20 de março de 2027 (sábado).";
/** The invitation on the guest's phone: they tap "Confirmar presença" and get their confirmation. */
function invite(name, birthday, tap, { people, mark, reminder } = {}) {
  const photo = birthday ? "capa.jpg) 50% 62%" : "casais/marfim-capa.jpg) 50% 17%";
  const text = reminder ? "Ainda não recebemos a sua resposta ao convite para o casamento de Lara e Kevin, no dia 22 de maio de 2027 (sábado)." : birthday ? BIRTHDAY : WEDDING;
  const valid = people ? ` <mark data-at="${mark}">Este convite é válido para ${people} pessoas.</mark>` : "";
  const reply = birthday ? "Confirmamos a sua presença no 1.º aniversário da Kiara." : "Confirmamos a sua presença no casamento de Lara e Kevin.";
  return chat("Vitana.rsvp", "", [
    [0.6, "", `${reminder ? "" : `<div class="ph" style="background:url(${ART}${photo}/cover"></div>`}<p>${birthday ? "Olá" : "Estimado(a)"} ${name},<br>${text}${valid}</p><div class="btn" data-tap="${tap}">Confirmar presença</div><div class="btn">Não poderei ir</div>`, "msg"],
    [tap + 0.4, "me", "Confirmar presença"],
    [tap + 1.3, "", `${birthday ? "Olá" : "Estimado(a)"} ${name},<br>${reply}`],
  ]);
}

/** Rows arriving one under the other, the list scrolling up. rows: [at, name, small, time]. */
function list(rows, icon) {
  return (s, at0) => {
    const card = el(s, "card white");
    const rs = rows.map(([at, n, small, time]) => { play("sent", at0 + at); return { at, e: el(card, "row", `${avatar(n)}<div><b>${n}</b><small>${icon(small)}</small></div><time>${time}</time>`) }; });
    return (t) => {
      const used = rs.reduce((a, r) => a + 136 * out((t - r.at) / 0.3), 0), scroll = Math.max(0, used - 955);
      rs.forEach((r, i) => { r.e.style.top = `${i * 136 - scroll}px`; r.e.style.opacity = cl((t - r.at) / 0.1); });
    };
  };
}
const PDF = '<svg width="26" height="32" viewBox="0 0 24 30" style="vertical-align:-5px;margin-right:12px"><path d="M3 0h12l9 9v18a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z" fill="#d93a3a"/></svg>';
const CALL = (m) => `<svg width="28" height="28" viewBox="0 0 26 26" fill="none" stroke="${m[0] === "N" ? "#d93a3a" : "#3a8f4d"}" stroke-width="3.4" stroke-linecap="round" style="vertical-align:-4px;margin-right:12px"><path d="M5 21L21 5M9 5h12v12"/></svg>${m}`;

/** One tap sends to everyone; some answer. people: [name, answer?]. */
function sendAll(before, sending, after, total, people, line) {
  return (s, at0) => {
    const go = el(s, "go"), card = el(s, "card white"), tap = 1.1, first = 1.4;
    card.style.cssText = "top:725px;height:805px";
    play("tap", at0 + tap);
    const rs = people.map(([n, answer], i) => {
      const e = el(card, "row", `${avatar(n)}<div><b>${n}</b><small class="w">Por enviar</small><small class="g"></small></div>${answer ? `<span class="ok ${answer === "Vem" ? "" : "no"}">${answer}</span>` : ""}`);
      e.style.top = `${i * 134}px`; e.style.height = "134px"; e.querySelector(".g").innerHTML = line(n);
      play("note", at0 + first + i * 0.17, [0, 2, 4, 7, 9, 12][i]);
      const yes = 2.9 + i * 0.25; if (answer) play("yes", at0 + yes);
      return { e, at: first + i * 0.17, yes };
    });
    return (t) => {
      const n = Math.round(total * cl((t - first) / 1.1));
      go.textContent = t < tap ? before : n < total ? `${sending} ${n} de ${total}` : after;
      go.style.background = n === total ? "#17653a" : "#ca1640"; pressed(go, t, tap);
      for (const r of rs) {
        const sent = t >= r.at, g = r.e.querySelector(".g"), ok = r.e.querySelector(".ok");
        r.e.querySelector(".w").style.display = sent ? "none" : "block"; g.style.display = sent ? "block" : "none"; g.style.opacity = out((t - r.at) / 0.5);
        if (ok) pop(ok, t, r.yes);
      }
    };
  };
}

/** The headcount adding itself up. feed: [name, "vem com 2"]. */
function headcount(coming, declined, waiting, feed) {
  return (s, at0) => {
    const card = el(s, "card white"), big = el(card, "big"), two = el(card, "two");
    const rs = feed.map(([n, a], i) => { const at = 0.7 + i * 0.6; play("yes", at0 + at); const e = el(card, "row", `${avatar(n)}<div><b>${n}</b></div><span class="ok ${a[0] === "N" ? "no" : ""}">${a}</span>`); e.style.top = `${502 + i * 151}px`; e.style.height = "151px"; return { e, at }; });
    return (t) => {
      big.innerHTML = `${count(t, 0.5, 2.8, coming)}<small>pessoas confirmadas</small>`;
      two.innerHTML = `<span><b>${count(t, 0.5, 2.8, declined)}</b>não vêm</span><span><b>${waiting + 40 - count(t, 0.5, 2.8, 40)}</b>sem resposta</span>`;
      for (const r of rs) rise(r.e, t, r.at, 30);
    };
  };
}

/** Lines written by hand, some struck out later. lines: [at, html, strikeAt?]. */
const writing = (e, t, at) => { e.style.clipPath = `inset(-20px ${100 - 100 * cl((t - at) / 0.45)}% -20px -20px)`; };
function strikes(e, t, at) { for (const x of e.querySelectorAll("s")) x.style.setProperty("--s", `${100 * out((t - at) / 0.3)}%`); }
function notebook(lines) {
  return (s, at0) => {
    const card = el(s, "card note");
    const ls = lines.map(([at, html, strike], i) => { play("tap", at0 + at); if (strike) play("tap", at0 + strike); const e = el(card, "", html); e.style.top = `${i * 116 + 4}px`; return { e, at, strike }; });
    return (t) => { for (const l of ls) { writing(l.e, t, l.at); if (l.strike) strikes(l.e, t, l.strike); } };
  };
}
function cake(lines) {
  return (s, at0) => {
    el(s, "floor"); el(s, "cake"); const note = el(s, "sticky");
    const ls = lines.map(([at, html, strike]) => { play("tap", at0 + at); return { e: el(note, "", html), at, strike }; });
    return (t) => { for (const l of ls) { writing(l.e, t, l.at); if (l.strike) strikes(l.e, t, l.strike); } };
  };
}

/** The programme in the invitation: tapping a moment opens its map. */
function programme(s, at0) {
  const card = el(s, "card white"), tap = 1.6; play("tap", at0 + tap); play("yes", at0 + tap + 0.6);
  const ms = [["13:00", "Cerimónia", "Igreja de São José"], ["15:00", "Copo-d'água", "Quinta das Acácias"], ["19:00", "Baile", "Salão Marfim"]]
    .map(([h, a, b], i) => { const e = el(card, "mo", `<time>${h}</time><div><b>${a}</b><small>${b}</small></div><span>Ver no mapa</span>`); e.style.top = `${i * 210}px`; return e; });
  const map = el(card, "map", '<svg width="936" height="745" viewBox="0 0 936 745"><rect width="936" height="745" fill="#e9ede1"/><path d="M610 0h326v250L700 300z" fill="#bcdcec"/><path d="M60 420h240v210H60z" fill="#cbe3bd"/><g stroke="#fff" fill="none"><path d="M-20 330L960 380M200-20l90 800M650-20L560 780M-20 660L960 610M-20 130L640 170" stroke-width="30"/></g><path id="way" d="M120 745L275 647L255 345L468 356" fill="none" stroke="#2a7de1" stroke-width="16" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/></svg><svg id="pin" width="110" height="140" viewBox="0 0 110 140" style="position:absolute;left:413px;top:222px"><path d="M55 138C20 90 4 78 4 52a51 51 0 01102 0c0 26-16 38-51 86z" fill="#ca1640"/><circle cx="55" cy="52" r="19" fill="#fff"/></svg><div class="pill" style="top:392px;translate:-50% 0;font-size:38px;color:#111b21;padding:14px 30px;box-shadow:0 4px 12px #0002">Igreja de São José</div>');
  return (t) => {
    const btn = ms[0].querySelector("span"), on = t > tap - 0.08; btn.style.background = on ? "#ca1640" : "#fff"; btn.style.color = on ? "#fff" : "#ca1640"; pressed(btn, t, tap);
    map.style.translate = `0 ${(1 - out((t - tap - 0.15) / 0.5)) * 760}px`;
    const k = out((t - tap - 0.5) / 0.35); map.querySelector("#pin").style.transform = `translateY(${-(1 - k) * 200}px)`; map.querySelector("#pin").style.opacity = k;
    map.querySelector("#way").style.strokeDashoffset = 1 - cl((t - tap - 0.9) / 1);
  };
}

/** One change of time, right in everyone's invitation. */
function newTime(s, at0) {
  const card = el(s, "card white"), edit = 1.1, save = 2.1; play("tap", at0 + edit); play("tap", at0 + save);
  const f = el(card, "field", "<label>Hora da festa</label><div><b></b><i>Guardar</i></div>");
  const rs = ["Tia Graça", "Primo Nelson", "Mãe do Yuran", "Mãe da Naila"].map((n, i) => { const e = el(card, "row", `${avatar(n)}<div><b>${n}</b><small>Convite da Kiara</small></div><span class="ok"></span>`); e.style.cssText = `top:${270 + i * 171}px;height:171px`; const at = save + 0.4 + i * 0.25; play("note", at0 + at, [0, 4, 7, 12][i]); return { e, at }; });
  return (t) => {
    f.querySelector("b").textContent = t < edit ? "14:00" : "15:30"; f.querySelector("b").style.scale = t < edit ? 1 : 1.12 - 0.12 * out((t - edit) / 0.3); pressed(f.querySelector("i"), t, save);
    for (const r of rs) { const o = r.e.querySelector(".ok"), done = t >= r.at; o.textContent = done ? "Sábado, 15:30" : "Sábado, 14:00"; o.style.cssText = done ? `scale:${1.15 - 0.15 * out((t - r.at) / 0.3)}` : "background:#eef0f1;color:#5b6a72"; o.style.fontSize = "36px"; }
  };
}

const PICTURE = (h, w, img, text) => `<div style="width:${w}px;height:${h}px;background:linear-gradient(#0000 40%,#000a),url(${ART}${img}/cover;font:600 40px/1.15 Outfit">${text}</div>`;
const COUPLE = PICTURE(330, 520, "casais/marfim-capa.jpg) 50% 20%", "Lara & Kevin"), BEAR = PICTURE(300, 440, "capa.jpg) 50% 66%", "Kiara faz 1 ano!");
const every = (from, step, rows) => rows.map((r, i) => [from + step * i, ...r]);
const NIGHT = [["Tia Graça", "20:41"], ["Primo Nelson", "20:44"], ["Dona Celeste", "20:52"], ["Edson Trabalho", "21:07"], ["Madrinha Rosa", "21:30"], ["Vizinha Amélia", "21:58"], ["Pastor Elias", "22:26"], ["Tio Armando", "23:03"], ["Sheila Faculdade", "23:39"], ["Prima Lurdes", "00:12"], ["Colega Hélio", "00:35"]];
const NIGHT_AT = NIGHT.map((_, i) => i < 2 ? -0.3 + i * 0.9 : 1.4 + (i - 2) * 0.42);
const JOY = [["Tia Graça", "Que lindos!!! 😍"], ["Primo Nelson", "Parabéns 🎉🎉"], ["Dona Celeste", "Deus abençoe 🙏"], ["Edson", "👏👏👏👏"], ["Madrinha Rosa", "Parabéns meus filhos ❤️"], ["Hélio", "Parabéns ao casal!"], ["Vizinha Amélia", "Lindo convite 😍"], ["Prima Lurdes", "Parabéns!!!"]];

// h: [at, headline]; it changes as the story goes. until: when the scene ends. `cover`: the frame for the cover image.
const REELS = {
  "um-a-um": { cover: 6.6,
    a: { bg: "#ca1640", ink: "#fff", until: 8.2, h: [...NIGHT_AT.map((at, i) => [at, `Convite ${i + 1} de 150.`]), [5.9, "Ainda enviam os convites um a um?"]],
      draw: list(NIGHT.map(([n, h], i) => [NIGHT_AT[i], n, "Convite_casamento.pdf", h]), (x) => PDF + x) },
    b: { bg: "#ffd34d", ink: "#201016", until: 5, h: "Com a Vitana, enviam a todos de uma vez.",
      draw: sendAll("Enviar a 150 convidados", "A enviar", "150 convites enviados", 150, [["Tia Graça", "Vem"], ["Primo Nelson", "Vem"], ["Dona Celeste"], ["Edson", "Não vem"], ["Madrinha Rosa", "Vem"], ["Tio Armando"]], (n) => `Estimado(a) <u>${n}</u>, Lara e Kevin…`) },
    end: "Uma lista, um envio e todos convidados." },
  "pdf": { cover: 8.6,
    a: { bg: "#f3dfe3", ink: "#201016", until: 10, h: [[-1, "Convite enviado. E agora?"], [7.4, "Um PDF não confirma presenças."]],
      draw: chat("Primo Nelson", "online", [[-0.3, "me", `${PDF}Convite_FINAL_v3.pdf`], [1.2, "", "Que lindo!!"], [2.3, "day", "3 dias depois"], [2.9, "me", "Então, vens?"], [4.2, "", "👍"], [5.4, "me", "Isso é um sim?"], [6.7, "", "😂😂"]]) },
    b: { bg: "#17413f", ink: "#fff", until: 6.4, h: "O convite da Vitana traz o botão.", draw: invite("Nelson", false, 2.6) },
    end: "O convidado responde num toque." },
  "parabens": { cover: 7.4,
    a: { bg: "#3d0a1b", ink: "#fff", until: 9.6, h: [[-1, "O convite foi para o grupo."], ...[[1.6, 4], [2.1, 11], [2.6, 23], [3.1, 38], [3.6, 52], [4.1, 69], [4.6, 87]].map(([t, n]) => [t, `${n} «parabéns».`]), [6.9, "87 «parabéns». E quantos vêm?"]],
      draw: chat("Família e amigos", "132 participantes", [[-0.3, "me", COUPLE, "pic"], ...every(1.1, 0.5, JOY), [5.7, "me", "E quem vem? 🙏"], [7.6, "day", "Visto por 63 pessoas"]]) },
    b: { bg: "#ffd34d", ink: "#201016", until: 5.4, h: "Com a Vitana, veem logo quem vem.", draw: headcount(118, 9, 14, [["Tia Graça", "Vem"], ["Primo Nelson", "Vem"], ["Edson", "Não vem"]]) },
    end: "Saibam quantos vêm mesmo." },
  "chamadas": { cover: 7.6,
    a: { bg: "#f6d5dc", ink: "#3d0a1b", until: 9, h: [[-1, "Faltam 10 dias. Quem vem?"], [6.6, "Quantas chamadas faltam?"]],
      draw: list([[-0.3, "Tio Armando", "Não atendeu", "17:05"], [1, "Sheila", "«Depois confirmo»", "17:12"], [2.1, "Prima Lurdes", "Não atendeu", "17:30"], [2.9, "Colega Hélio", "«Ainda não sei»", "17:41"], [3.7, "Tio Armando", "Não atendeu", "17:48"], [4.3, "Vizinha Amélia", "«Ligo-te amanhã»", "17:56"], [4.9, "Tio Armando", "Não atendeu", "18:09"], [5.4, "Prima Lurdes", "Não atendeu", "18:15"], [5.9, "Tio Armando", "Não atendeu", "18:22"]], CALL) },
    b: { bg: "#3d0a1b", ink: "#fff", until: 6.2, h: "A Vitana lembra quem ainda não respondeu.", draw: invite("Tio Armando", false, 2.8, { reminder: true }) },
    end: "Lembretes sem telefonemas." },
  "quantos": { cover: 7.6,
    a: { bg: "#f3c64e", ink: "#201016", until: 9.2, h: [[-1, "Quantos lugares, afinal?"], [6.4, "O tio Armando vem com dois ou com cinco?"]],
      draw: notebook([[-0.6, "Tia Graça  <s>2</s>  3", 1.2], [0.6, "Primo Nelson + 1?"], [1.6, "<s>Dona Celeste 1</s>  4", 2.5], [2.9, "Madrinha Rosa + netos"], [3.7, "Edson  (ligar!)"], [4.4, "Tio Armando  2?  5??"], [5.3, "Total  <s>118 131</s>  ???", 6]]) },
    b: { bg: "#1d4d4f", ink: "#fff", until: 6.8, h: "Cada convite diz para quantas pessoas é.", draw: invite("Tio Armando", false, 3.4, { people: 2, mark: 1.6 }) },
    end: "E o total aparece feito no painel." },
  "localizacao": { cover: 7.4,
    a: { bg: "#1d4d4f", ink: "#fff", until: 9, h: [[-1, "«Manda a localização.»"], [2.2, "«Manda a localização.»\nOutra vez."], [5.2, "«Manda a localização.»\nE outra."]],
      draw: chat("Casamento L&K", "Sábado, dia do casamento", [[-0.3, "Primo Nelson", "Manda a localização"], [1.1, "Dona Celeste", "Filha, a igreja é onde mesmo?"], [2.3, "Edson", "Bro, localização pf 🙏"], [3.3, "Tia Graça", "Estamos perdidos"], [4.2, "Vizinha Amélia", "Localização??"], [5, "Tio Armando", "Não encontro o PDF. Manda o mapa"], [6, "Prima Lurdes", "Já começou? Onde é?"], [7, "Colega Hélio", "Estou noutro casamento 😭"]]) },
    b: { bg: "#ffd34d", ink: "#201016", until: 5.8, h: "No convite da Vitana, o mapa está lá.", draw: programme },
    end: "Cada momento com o seu mapa." },
  "turma": { birthday: 1, cover: 7.6,
    a: { bg: "#ffd34d", ink: "#1d1b4b", until: 9.4, h: [[-1, "O convite está aqui."], [2.6, "O convite está lá em cima."], [6, "Perdeu-se no grupo da turma."]],
      draw: chat("Turma 2.ª B", "41 participantes", [[-0.3, "me", BEAR, "pic"], [1.1, "Mãe do Yuran", "Amanhã há teste de quê?"], ...every(1.9, 0.5, [["Pai da Shelsea", "Quem tem a foto do TPC?"], ["Mãe do Júnior", "Vendo bolos e salgados 🍰"], ["Mãe da Naila", "Alguém viu um casaco azul?"], ["Pai do Yuran", "👍"], ["Mãe do Denzel", "A reunião é às quantas?"], ["Pai da Shelsea", "Matemática, página 34"], ["Mãe do Júnior", "Ainda há salgados!"]]), [6.6, "me", "Então, vêm à festa? 😊"], [7.7, "Mãe do Yuran", "Qual festa?"]]) },
    b: { bg: "#1d1b4b", ink: "#fff", until: 6.2, h: "Com a Vitana, vai direto para cada família.", draw: invite("Mãe do Yuran", true, 2.6) },
    end: "Um convite que não se perde no grupo." },
  "bolo": { birthday: 1, cover: 6,
    a: { bg: "#cdb4e8", ink: "#33124f", until: 7.8, h: [[-1, "O bolo é para 40."], [4.9, "O bolo é para 40. Quantos vêm?"]],
      draw: cake([[-0.6, "Bolo: 40"], [0.7, "Sumos: 40"], [1.5, "Cadeiras: 35"], [2.5, "Convidados:"], [3.1, "<s>40</s> <s>52</s>", 4], [4.4, '<span style="color:#c22;font-size:150px;line-height:1">???</span>']]) },
    b: { bg: "#33124f", ink: "#fff", until: 5.4, h: "As confirmações somam-se sozinhas.", draw: headcount(47, 5, 3, [["Mãe do Yuran", "Vem com 3"], ["Tia Graça", "Vem com 2"], ["Colega Hélio", "Não vem"]]) },
    end: "Encomendem o bolo com o número certo." },
  "hora-mudou": { birthday: 1, cover: 8,
    a: { bg: "#e8562a", ink: "#fff", until: 9.6, h: [[-1, "Convite enviado!"], [1.5, "A hora mudou."], [6.8, "A hora mudou.\nO convite já foi enviado."]],
      draw: chat("Festa da Kiara", "38 participantes", [[-0.3, "me", PICTURE(300, 440, "capa.jpg) 50% 66%", "Kiara faz 1 ano!<br>Sábado, 14h"), "pic"], [1.5, "me", "ATENÇÃO: afinal é às 15h30!!"], [2.7, "me", "Ignorem o convite de cima 🙏"], [4, "Primo Nelson", "Então é 14h ou 15h30?"], [5.3, "Mãe do Yuran", "Só vi a imagem..."], [6.5, "Tia Graça", "Já estou à porta"]]) },
    b: { bg: "#17413f", ink: "#fff", until: 5.6, h: "Na Vitana, mudam a hora uma vez.", draw: newTime },
    end: "E o convite de todos fica certo." },
  "primos": { birthday: 1, cover: 7.6,
    a: { bg: "#12766f", ink: "#fff", until: 9.4, h: [[-1, "Convidaram o Yuran."], [1.4, "Já são 4."], [2.8, "Já são 9."], [4, "Já são 12."], [5.2, "Já são 18."], [6.7, "«Posso levar os primos?»"]],
      draw: chat("Festa da Kiara", "", [[-0.3, "me", "O Yuran está convidado! 🎈"], [1.2, "Mãe do Yuran", "Posso levar os primos? São 3"], [2.6, "Pai da Shelsea", "Somos 5, há problema?"], [3.8, "Mãe do Júnior", "Ele e os 2 irmãos, sim?"], [5, "Primo Nelson", "Somos 4. Ou 6"], [6.2, "me", "Claro... 😬"], [7.4, "Mãe da Naila", "A avó também quer ir 😊"]]) },
    b: { bg: "#ffc9d6", ink: "#5b0f2c", until: 6.8, h: "Na Vitana, o convite diz para quantos é.", draw: invite("Mãe do Yuran", true, 3.4, { people: 2, mark: 1.6 }) },
    end: "Cada um sabe quantos pode levar." },
};

(async () => {
  const r = REELS[new URLSearchParams(location.search).get("r") ?? "um-a-um"];
  await Promise.all([...document.fonts].map((f) => f.load()));
  const HEART = '<svg width="64" height="60" viewBox="0 0 24 22" fill="#ca1640"><path d="M12 22C4 15.500 0 11.500 0 6.700 0 2.800 2.900 0 6.400 0 8.700 0 10.800 1.200 12 3c1.200-1.800 3.300-3 5.600-3C21.100 0 24 2.800 24 6.700 24 11.500 20 15.500 12 22z"/></svg>';
  const cut = r.a.until, end = cut + r.b.until, total = end + 2.8;
  const scene = (d, from) => {
    const s = document.createElement("section"); s.style.cssText = `background:${d.bg};color:${d.ink}`; document.body.append(s);
    const hs = (typeof d.h === "string" ? [[-1, d.h]] : d.h).map(([at, text]) => { const e = document.createElement("h1"); e.textContent = text; s.append(e); return { at, e }; });
    const draw = d.draw(s, from);
    return (t) => { hs.forEach((h, i) => { h.e.style.opacity = t >= h.at && t < (hs[i + 1]?.at ?? 1e9) ? 1 : 0; h.e.style.translate = `0 ${(1 - out((t - h.at) / 0.3)) * 26}px`; }); draw(t); s.style.translate = from ? `0 ${(1 - out(t / 0.5)) * 1920}px` : ""; };
  };
  const a = scene(r.a, 0), b = scene(r.b, cut);
  const last = document.createElement("section"); last.id = "end"; document.body.append(last);
  last.innerHTML = `<h1>${r.end}</h1><div class="brand"><i>${HEART}</i>vitana.rsvp</div><p class="sub">Convites digitais de ${r.birthday ? "aniversário" : "casamento"}</p>`;
  play("slide", cut); play("end", end + 0.35);
  window.draw = (t) => {
    a(Math.min(t, cut + 0.5)); b(t - cut);
    last.style.translate = `0 ${(1 - out((t - end) / 0.5)) * 1920}px`;
    rise(last.children[1], t, end + 0.4); rise(last.children[2], t, end + 0.6);
  };
  window.draw(0);
  await Promise.all([...document.querySelectorAll("*")].flatMap((e) => [...getComputedStyle(e).backgroundImage.matchAll(/url\("([^"]+)"\)/g)].map((m) => { const i = new Image(); i.src = m[1]; return i.decode(); })));
  window.REEL = { total, cover: r.cover, sounds };
  if (!location.hash) { const s = performance.now(); (function f() { window.draw(((performance.now() - s) / 1000) % total); requestAnimationFrame(f); })(); }
})();
