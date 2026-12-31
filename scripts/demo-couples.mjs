/**
 * Draws the wedding demos' couples: public/demo-art/casais/{couple}-{name}.jpg,
 * and the pictures named by their whole path (a cover without a photo, the ads).
 * They're our own drawings, never photos: no real person's face, and nobody
 * else's picture, is in a demo. Run it after changing one, then redraw the
 * cards with scripts/demo-screens.mjs:
 *   node scripts/demo-couples.mjs [couple or path ...]
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { printPattern } from "../src/components/invite/cloth/prints.ts";

const OUT = "public/demo-art/casais";

/** Each demo's couple: their looks, what they wear, and the colours of the place. */
const COUPLES = {
  mpingo: { skin: "#7A4A2E", skin2: "#8A5636", hair: "#17100D", suit: "#2B2933", lapel: "#C9A24A", tie: "#C9A24A", dress: "#F6EBD3", trim: "#D4AF37", veil: null, updo: "crown", beard: true, flowers: ["#D4AF37", "#F3DFA6", "#8C6A1F"], leaf: "#5B4A20" },
  marfim: { skin: "#6B3F28", skin2: "#7C4A30", hair: "#1A1210", suit: "#F4EBDC", lapel: "#2C2723", tie: "#2C2723", dress: "#FFFDF8", trim: "#D8C49A", veil: "#FFFFFF", updo: "bun", beard: false, flowers: ["#FFF7E6", "#EFD9A8", "#E2B9A0"], leaf: "#7F8B62" },
  portas: { skin: "#8A5A3C", skin2: "#7A4B31", hair: "#1E1512", suit: "#8A9A86", lapel: "#74856F", tie: "#2F4F6B", dress: "#FFFFFF", trim: "#CFE0CF", veil: null, updo: "afro", beard: true, flowers: ["#F7C9CF", "#FFFFFF", "#E88F9B"], leaf: "#4F7F4C" },
  album: { skin: "#75452C", skin2: "#8B5639", hair: "#1B1311", suit: "#8FA3B8", lapel: "#7A8FA6", tie: "#F2E6D2", dress: "#FFF8F0", trim: "#E7CDB4", veil: "#FFF8F0", updo: "long", beard: false, flowers: ["#F0A07C", "#FBE3C8", "#E9765B"], leaf: "#6E8F78" },
  revista: { skin: "#603722", skin2: "#75452C", hair: "#140D0B", suit: "#6E1F2C", lapel: "#571722", tie: "#1C1214", dress: "#FBF3EC", trim: "#E3C9BC", veil: null, updo: "short", beard: false, flowers: ["#A62B3B", "#E9B9A9", "#F6E4D8"], leaf: "#5D6A4B" },
  // Vitana's own templates: the brand's crimson, blush and white.
  vitana: { skin: "#6E422B", skin2: "#84522F", hair: "#17100E", suit: "#23242C", lapel: "#16171D", tie: "#CA1640", dress: "#FFFFFF", trim: "#F3C3CF", veil: null, updo: "bun", beard: true, flowers: ["#CA1640", "#F7B6C5", "#FFFFFF"], leaf: "#6F8570" },
  capulana: { skin: "#6A3D27", skin2: "#7A4A2E", hair: "#17100E", suit: "#27318B", lapel: "#1B2266", tie: "#F4A91F", dress: "#F4A91F", trim: "#C93A1C", veil: null, updo: "crown", beard: true, flowers: ["#C93A1C", "#FFF6E3", "#F4A91F"], leaf: "#5B7A3E" },
  festa: { skin: "#6E422B", skin2: "#75452C", hair: "#17100E", suit: "#23242C", lapel: "#16171D", tie: "#CA1640", dress: "#CA1640", trim: "#FBE3E9", veil: null, updo: "afro", beard: false, flowers: ["#CA1640", "#F7B6C5", "#FFFFFF"], leaf: "#6F8570" },
};

// ── Small helpers ──────────────────────────────────────────────────────────

/** A steady "random" sequence, so a drawing comes out the same every time. */
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const at = (x, y, body, { s = 1, sx = s, r = 0, o = 1 } = {}) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx} ${s})" opacity="${o}">${body}</g>`;
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
let ids = 0;
const gradient = (stops, vertical = true) => {
  const id = `g${ids++}`;
  return [`<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">${stops.map((c, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`, `url(#${id})`];
};
/** A capulana to dress in, in other inks: its pattern and its fill. */
const inked = (i, ground, scale, inks) => { const id = `c${ids++}`; return [printPattern(id, i, ground, scale, inks), `url(#${id})`]; };
/** Quiet enough for a caption over it. */
const DEEP = ["#8F1130", "#E8637F", "#8F1130"];
const sky = (w, h, ...stops) => { const [def, url] = gradient(stops); return `${def}<rect width="${w}" height="${h}" fill="${url}"/>`; };
const glow = (x, y, r, color, o = 0.6) => { const id = `r${ids++}`; return `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${o}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`; };

// ── Things ─────────────────────────────────────────────────────────────────

const rose = (x, y, r, color) => at(x, y, `${many(6, (i) => `<ellipse cx="0" cy="-15" rx="13" ry="16" fill="${color}" stroke="#000" stroke-opacity=".08" stroke-width="1.5" transform="rotate(${i * 60})"/>`)}<circle r="13" fill="${color}"/><path d="M-8 1a8 8 0 0 1 15-3M6 3a7 7 0 0 1-12 3" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2.4" stroke-linecap="round"/>`, { s: r / 28 });
const leaf = (x, y, r, turn, color) => at(x, y, `<path d="M0 0C-16-22-12-52 0-70 12-52 16-22 0 0Z" fill="${color}"/><path d="M0-4V-56" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`, { s: r / 70, r: turn });
const bouquet = (c, x, y, s = 1) => at(x, y, `${many(11, (i) => leaf(0, 0, 105, i * 32.7, c.leaf))}<path d="M-16 40L-24 150H24L16 40Z" fill="${c.leaf}"/><path d="M-20 82H20L22 104H-22Z" fill="${c.trim}"/>${many(8, (i) => rose(Math.cos(i * 0.785) * 52, Math.sin(i * 0.785) * 46, 32, c.flowers[i % 3]))}${rose(0, 0, 38, c.flowers[0])}`, { s });
const garland = (c, points, r) => points.map(([x, y], i) => leaf(x, y, r * 2.1, i * 67, c.leaf) + leaf(x, y, r * 2.1, i * 67 + 180, c.leaf)).join("") + points.map(([x, y], i) => rose(x, y, i % 2 ? r * 0.78 : r, c.flowers[i % 3])).join("");
const archPoints = (cx, base, rx, top, n) => { const straight = top + rx; const side = Math.floor(n / 4); return [
  ...Array.from({ length: side }, (_, i) => [cx - rx, base - (i / side) * (base - straight)]),
  ...Array.from({ length: n - 2 * side }, (_, i) => { const a = Math.PI * (1 - i / (n - 2 * side - 1)); return [cx + Math.cos(a) * rx, straight - Math.sin(a) * rx]; }),
  ...Array.from({ length: side }, (_, i) => [cx + rx, straight + ((i + 1) / side) * (base - straight)]),
].map(([x, y], i) => [x + (i % 3 - 1) * 9, y + (i % 2 ? 7 : -7)]); };
const stars = (w, h, n, color, seed = 7) => { const d = dice(seed); return many(n, () => `<circle cx="${d() * w}" cy="${d() * h}" r="${1 + d() * 2.6}" fill="${color}" opacity="${0.3 + d() * 0.7}"/>`); };
const lights = (w, y, sag, color) => `<path d="M0 ${y}Q${w / 2} ${y + sag * 2} ${w} ${y}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="3"/>${many(11, (i) => { const t = (i + 0.5) / 11; const py = y + 4 * sag * t * (1 - t); return glow(t * w, py + 16, 44, color, 0.75) + `<circle cx="${t * w}" cy="${py + 14}" r="9" fill="${color}"/>`; })}`;
const palm = (x, y, s, color, lean = 40) => at(x, y, `<path d="M-14 0Q${lean * 0.2 - 8} -300 ${lean - 7} -560H${lean + 7}Q${lean * 0.4 + 12} -300 16 0Z" fill="${color}"/>${[-168, -140, -112, -82, -52, -24, 6, 28].map((a) => at(lean, -560, `<path d="M0 0Q110-70 250 34Q120-14 0 14Z" fill="${color}"/>${many(9, (i) => `<path d="M${30 + i * 23} ${-22 + Math.abs(i - 3) * 5}l${8} 62l12-58Z" fill="${color}"/>`)}`, { r: a, s: Math.abs(a + 82) > 60 && a < -90 ? -1 : 1, sx: 1 })).join("")}`, { s });
const tree = (x, y, s, trunk, greens) => at(x, y, `<path d="M-24 0Q-10-150-14-300H16Q12-150 28 0Z" fill="${trunk}"/><path d="M0-200L-90-330M2-220L96-340" stroke="${trunk}" stroke-width="16"/>${[[-130, -350, 120, 0], [130, -360, 125, 0], [0, -330, 130, 1], [-75, -460, 125, 1], [80, -470, 120, 2], [0, -540, 105, 2]].map(([a, b, r, g]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${greens[g]}"/>`).join("")}`, { s });
const candle = (x, y, h, color) => `${glow(x, y - h - 24, 110, "#FFC861", 0.6)}<rect x="${x - 15}" y="${y - h}" width="30" height="${h}" rx="4" fill="${color}"/><path d="M${x} ${y - h - 52}q18 28 0 46q-18-18 0-46Z" fill="#FFD98A"/>`;
const ring = (x, y, r, gem) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#B98A2C" stroke-width="${r * 0.2}"/><circle cx="${x}" cy="${y}" r="${r * 1.02}" fill="none" stroke="#F0CF7C" stroke-width="${r * 0.09}"/>${gem ? at(x, y - r * 1.22, `<path d="M-34-14L-18-34H18L34-14L0 30Z" fill="#EAF6FB"/><path d="M-34-14H34M-12-14L0 30L12-14L0-34Z" fill="none" stroke="#9CC4D6" stroke-width="3"/>`, { s: r / 95 }) : ""}`;
const cake = (c, x, y, s) => at(x, y, `<ellipse cy="8" rx="250" ry="26" fill="${c.trim}"/><path d="M-30 20H30L60 110H-60Z" fill="${c.trim}"/>${[[200, 0, 150], [145, 150, 130], [95, 280, 115]].map(([w, up, h], i) => `<rect x="${-w}" y="${-up - h}" width="${w * 2}" height="${h}" rx="14" fill="${i % 2 ? c.flowers[1] : c.dress}"/><rect x="${-w}" y="${-up - 20}" width="${w * 2}" height="14" fill="${c.trim}"/><rect x="${w * 0.4}" y="${-up - h}" width="${w * 0.6}" height="${h}" rx="14" fill="#000" opacity=".05"/>`).join("")}${garland(c, [[-160, -150], [-115, -168], [-68, -160], [80, -285], [120, -292], [-20, -408], [26, -412]], 30)}`, { s });

// ── People: drawn, eyes closed and smiling ─────────────────────────────────
// A figure's face is around 0,0 and about 180 wide; their feet are at 1180.

const face = (skin) => `<path d="M-44 96V176Q0 214 44 176V96Z" fill="${skin}"/><path d="M-44 128Q0 176 44 124V150Q0 196-44 156Z" fill="#000" opacity=".18"/>
<path d="M-88-20C-90 60-52 122 0 124 52 122 90 60 88-20 86-96 44-124 0-124S-86-96-88-20Z" fill="${skin}"/>
<g fill="none" stroke="#1A0F0B" stroke-linecap="round"><path d="M-56 0Q-38 14-20 0M20 0Q38 14 56 0" stroke-width="5"/><path d="M-60-30Q-40-42-20-32M20-32Q40-42 60-30" stroke-width="6" opacity=".75"/></g>
<path d="M-4 8Q-14 36 0 40Q8 41 12 36" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>
<circle cx="-56" cy="38" r="20" fill="#D9604A" opacity=".16"/><circle cx="56" cy="38" r="20" fill="#D9604A" opacity=".16"/>`;
const HAIR = {
  bun: [`<circle cy="-138" r="58"/>`, `<path d="M-94 6C-108-100-58-146 0-146S108-100 94 6C84-52 60-84 0-92-60-84-84-52-94 6Z"/>`],
  crown: [`<ellipse cy="-128" rx="86" ry="66"/>`, `<path d="M-94 6C-108-100-58-142 0-142S108-100 94 6C84-50 54-78-20-90-66-70-86-44-94 6Z"/>`],
  afro: [`<circle cy="-56" r="146"/>`, `<path d="M-92-6C-104-104-50-140 0-140S104-104 92-6C78-54 50-80 0-82-50-80-78-54-92-6Z"/>`],
  long: [`<path d="M-104-40C-112-150 112-150 104-40C112 60 150 170 132 290Q110 340 70 310H-70Q-110 340-132 290C-150 170-112 60-104-40Z"/>`, `<path d="M-94 10C-108-100-58-144 0-144S108-100 94 10C88-44 60-80 14-106-20-70-74-60-94 10Z"/>`],
  short: ["", `<path d="M-94 14C-110-100-60-146 0-146S110-100 94 14C88-40 74-72 46-86-10-70-70-74-94 14Z"/>`],
};
/** Seen from behind: the same head, all hair. */
const backOfHead = (skin, hair) => `<path d="M-42 80V180H42V80Z" fill="${skin}"/><path d="M-90-20C-92 60-54 116 0 118 54 116 92 60 90-20 88-98 44-134 0-134S-88-98-90-20Z" fill="${hair}"/>`;

function bride(c, { back, tilt = 0, full, flowers = true } = {}) {
  const [behind, cap] = HAIR[c.updo];
  const [dressDef, dress] = c.cloth ? inked(c.cloth, c.dress, 0.8, c.inks ?? [c.flowers[1], "#FFFFFF", "#8F1130"]) : gradient([c.dress, c.dress, c.trim]);
  const veil = c.veil ? `<path d="M-70-130C-190 60-230 ${full ? 700 : 400}-${full ? 330 : 250} ${full ? 1150 : 700}H${full ? 330 : 250}C230 ${full ? 700 : 400} 190 60 70-130Z" fill="${c.veil}" opacity="${back ? 0.62 : 0.42}"/>` : "";
  const skirt = full ? `<path d="M-84 440C-150 640-260 960-300 1180Q0 1230 300 1180C260 960 150 640 84 440Z" fill="${dress}"/><path d="M-40 480Q-110 820-140 1190M30 480Q80 820 100 1196M70 470Q170 800 220 1186" fill="none" stroke="#000" stroke-opacity=".07" stroke-width="6"/>` : "";
  const head = back
    ? `<g fill="${c.hair}">${behind}</g>${backOfHead(c.skin2, c.hair)}${garland(c, [[-34, -84], [0, -96], [34, -84]], 20)}`
    : `${face(c.skin2)}<path d="M-26 66Q0 90 26 66Q0 74-26 66Z" fill="#9E2F3A" stroke="#9E2F3A" stroke-width="5" stroke-linejoin="round"/><g fill="${c.hair}">${cap}</g><circle cx="-88" cy="44" r="8" fill="${c.trim}"/><circle cx="88" cy="44" r="8" fill="${c.trim}"/><circle cx="-88" cy="62" r="6" fill="#FFF"/><circle cx="88" cy="62" r="6" fill="#FFF"/>${garland(c, [[56, -98], [80, -68], [28, -118]], 22)}`;
  return `${dressDef}${back ? "" : veil + at(0, 0, `<g fill="${c.hair}">${behind}</g>`, { r: tilt })}${skirt}
<path d="M-44 158C-90 184-142 188-158 240C-168 300-150 420-112 500L-70 520V300H70V520L112 500C150 420 168 300 158 240C142 188 90 184 44 158Q0 196-44 158Z" fill="${c.skin2}"/>
<path d="M-106 262Q-54 214 0 262Q54 214 106 262C112 340 92 400 84 450Q0 478-84 450C-92 400-112 340-106 262Z" fill="${dress}"/><path d="M-106 262Q-54 214 0 262Q54 214 106 262" fill="none" stroke="${c.trim}" stroke-width="7"/><path d="M-85 430Q0 456 85 430V452Q0 480-85 452Z" fill="${c.trim}"/>
${full ? "" : `<path d="M-84 446C-130 540-190 640-210 900H210C190 640 130 540 84 446Z" fill="${dress}"/>`}
${back ? `<path d="M-60 250L0 420L60 250" fill="none" stroke="${c.trim}" stroke-width="5"/>${at(0, 0, head, { r: tilt })}${veil}`
    : `<path d="M-46 206Q0 246 46 206" fill="none" stroke="${c.trim}" stroke-width="5"/>${at(0, 0, head, { r: tilt })}${flowers ? `<path d="M-154 300C-176 420-130 520-20 540M154 300C176 420 130 520 20 540" fill="none" stroke="${c.skin2}" stroke-width="46" stroke-linecap="round"/>${bouquet(c, 0, 520, 1.05)}` : ""}`}`;
}

function groom(c, { back, tilt = 0, full } = {}) {
  const legs = full ? `<path d="M-116 640L-104 1160H-14L0 760L14 1160H104L116 640Z" fill="${c.suit}"/><path d="M-14 1160L0 760L14 1160" fill="#000" opacity=".22"/><path d="M-110 1156H-12V1184H-132Q-134 1164-110 1156ZM110 1156H12V1184H132Q134 1164 110 1156Z" fill="#1C1412"/>` : "";
  const beard = c.beard ? `<path d="M-88-4C-90 78-54 134 0 136 54 134 90 78 88-4C82 44 62 58 36 54Q0 44-36 54C-62 58-82 44-88-4Z" fill="${c.hair}"/>` : "";
  const head = back ? `${backOfHead(c.skin, c.hair)}<path d="M-88 10a14 22 0 0 0 0 40M88 10a14 22 0 0 1 0 40" fill="${c.skin}"/>`
    : `<ellipse cx="-90" cy="8" rx="15" ry="24" fill="${c.skin}"/><ellipse cx="90" cy="8" rx="15" ry="24" fill="${c.skin}"/>${face(c.skin)}${beard}<path d="M-24 70Q0 90 24 70" fill="none" stroke="${c.beard ? "#C98B78" : "#4A2018"}" stroke-width="7" stroke-linecap="round"/><path d="M-92-6C-104-104-54-140 0-140S104-104 92-6L78-52Q70-78 44-80H-44Q-70-78-78-52Z" fill="${c.hair}"/>`;
  const arms = `<path d="M-188 290C-206 420-204 540-186 660M188 290C206 420 204 540 186 660" fill="none" stroke="${c.suit}" stroke-width="72" stroke-linecap="round"/><path d="M-150 320V640M150 320V640" stroke="#000" stroke-opacity=".14" stroke-width="6"/>${full ? `<circle cx="-184" cy="706" r="26" fill="${c.skin}"/><circle cx="184" cy="706" r="26" fill="${c.skin}"/>` : ""}`;
  return `${legs}<path d="M-52 158C-110 186-196 190-216 262C-226 300-206 340-170 350L-150 680Q0 706 150 680L170 350C206 340 226 300 216 262C196 190 110 186 52 158Z" fill="${c.suit}"/>${full ? arms : `<path d="M-214 270C-240 420-240 640-236 900H236C240 640 240 420 214 270L150 330V700H-150V330Z" fill="${c.suit}"/><path d="M-150 700H150V900H-150Z" fill="${c.suit}"/>`}
${back ? `<path d="M0 200V680" stroke="#000" stroke-opacity=".16" stroke-width="5"/>` : `<path d="M-56 154L0 440L56 154Q0 200-56 154Z" fill="#FFFFFF"/><path d="M-58 152L-104 214L-80 250L-100 268L0 470L-12 400ZM58 152L104 214L80 250L100 268L0 470L12 400Z" fill="${c.lapel}"/><circle cy="510" r="8" fill="${c.lapel}"/><circle cy="570" r="8" fill="${c.lapel}"/>`}
${at(0, 0, head, { r: tilt })}${back ? "" : `<path d="M0 214L-46 190V240ZM0 214L46 190V240Z" fill="${c.tie}"/><circle cy="215" r="11" fill="${c.tie}"/>${leaf(-112, 318, 50, -20, c.leaf)}${rose(-112, 300, 24, c.flowers[0])}`}`;
}

/** The two standing together; `y` is where their feet are. */
const together = (c, x, y, s, { back } = {}) => at(x, y, `<ellipse cy="0" rx="430" ry="32" fill="#000" opacity=".16"/>${at(-150, -1180 * 1.04, groom(c, { full: true, back, tilt: back ? 6 : 5 }), { s: 1.04 })}${at(140, -1080, bride(c, { full: true, back, tilt: back ? -7 : -6 }), { s: 0.92 })}`, { s });
/** The two up close, heads leaning together; `y` is the height of their faces. */
const close = (c, x, y, s) => at(x, y, `${at(-128, -20, groom(c, { tilt: 7 }), { s: 1.05 })}${at(128, 48, bride(c, { tilt: -9, flowers: false }), { s: 0.98 })}`, { s });

// ── Places ─────────────────────────────────────────────────────────────────

const night = (w, h, moon = true) => `${sky(w, h, "#0B0A0D", "#1D1813", "#3A2C15")}${stars(w, h * 0.7, 70, "#F3DFA6")}${moon ? `${glow(w * 0.74, h * 0.15, w * 0.3, "#E9C46A", 0.45)}<circle cx="${w * 0.74}" cy="${h * 0.15}" r="${w * 0.075}" fill="#F0D48A"/>` : ""}`;
const bay = (w, h) => { const d = dice(11); const y = h * 0.62; return `<g fill="#0A090B">${many(16, (i) => { const bh = 40 + d() * 190; return `<rect x="${i * w / 16}" y="${y - bh}" width="${w / 16 - 3}" height="${bh}"/>`; })}</g>${many(60, () => `<rect x="${d() * w}" y="${y - d() * 120}" width="6" height="9" fill="#F0C869" opacity=".8"/>`)}<rect y="${y}" width="${w}" height="${h}" fill="#15110D"/>${many(26, () => { const lw = 30 + d() * 120; return `<rect x="${d() * w}" y="${y + 12 + d() * h * 0.36}" width="${lw}" height="4" rx="2" fill="#D4AF37" opacity="${0.12 + d() * 0.4}"/>`; })}<rect y="${h * 0.85}" width="${w}" height="${h}" fill="#4A3819"/><rect y="${h * 0.85}" width="${w}" height="8" fill="#D4AF37"/>${glow(w / 2, h * 0.52, w * 0.62, "#E0AE48", 0.6)}`; };
const drapes = (w, h) => `${sky(w, h, "#FBF5E9", "#F3E9D6", "#E9DBC1")}${many(9, (i) => `<path d="M${i * w / 8 - 50} 0Q${i * w / 8 - 16} ${h / 2} ${i * w / 8 - 50} ${h}H${i * w / 8}Q${i * w / 8 + 26} ${h / 2} ${i * w / 8} 0Z" fill="#fff" opacity=".5"/>`)}`;
const garden = (w, h) => `${sky(w, h, "#E8F3DC", "#C9E2B8", "#9CC58B")}${glow(w * 0.5, h * 0.22, w * 0.6, "#FFFBE0", 0.9)}${tree(w * 0.02, h * 0.74, w / 780, "#6B5138", ["#6FA35F", "#86B871", "#A3CD8A"])}${tree(w * 0.98, h * 0.74, w / 740, "#6B5138", ["#649A58", "#7EB26B", "#9CC785"])}<path d="M0 ${h * 0.71}Q${w / 2} ${h * 0.66} ${w} ${h * 0.71}V${h}H0Z" fill="#7FB06A"/><path d="M${w * 0.42} ${h * 0.69}H${w * 0.58}L${w * 0.86} ${h}H${w * 0.14}Z" fill="#EADFC4"/>`;
const lagoon = (w, h) => `${sky(w, h, "#BFE1E8", "#FBE6CC", "#F9CFA8")}<circle cx="${w * 0.24}" cy="${h * 0.3}" r="${w * 0.08}" fill="#FFF4DA"/>${glow(w * 0.24, h * 0.3, w * 0.32, "#FFF4DA", 0.8)}<rect y="${h * 0.52}" width="${w}" height="${h * 0.22}" fill="#6FB4BE"/>${many(12, (i) => `<rect x="${(i * 173) % w}" y="${h * (0.54 + (i % 6) * 0.026)}" width="${w * 0.12}" height="4" rx="2" fill="#fff" opacity=".5"/>`)}<path d="M0 ${h * 0.71}Q${w * 0.4} ${h * 0.67} ${w} ${h * 0.73}V${h}H0Z" fill="#F1DDBA"/>`;
const sunset = (w, h) => `${sky(w, h, "#3B1220", "#8E2C36", "#E0785A", "#F3BE93")}<circle cx="${w * 0.5}" cy="${h * 0.56}" r="${w * 0.17}" fill="#FCE3BF"/>${glow(w * 0.5, h * 0.56, w * 0.45, "#FCE3BF", 0.6)}<rect y="${h * 0.64}" width="${w}" height="${h * 0.12}" fill="#5B1B2A"/>${many(9, (i) => `<rect x="${w * (0.36 + (i % 3) * 0.05)}" y="${h * (0.65 + i * 0.011)}" width="${w * 0.18}" height="4" rx="2" fill="#F6C79B" opacity=".6"/>`)}<rect y="${h * 0.75}" width="${w}" height="${h * 0.25}" fill="#2A0D17"/>`;
const shade = (w, h, from, to, color, o) => `<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="${from}" stop-color="${color}" stop-opacity="0"/><stop offset="${to}" stop-color="${color}" stop-opacity="${o}"/></linearGradient><rect width="${w}" height="${h}" fill="url(#shade)"/>`;
const plain = (w, h, a, b, light) => `${sky(w, h, a, b)}${glow(w / 2, h * 0.36, w * 0.62, light, 0.75)}`;
const blush = (w, h) => plain(w, h, "#FDEEF1", "#F4B9C6", "#FFFFFF");
const balloon = (x, y, r, color) => `<path d="M${x} ${y + r * 1.2}q${r * 0.3} ${r * 1.4} 0 ${r * 3}" fill="none" stroke="#8F1130" stroke-opacity=".45" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.18}" fill="${color}"/><path d="M${x - 9} ${y + r * 1.3}L${x} ${y + r * 1.13}L${x + 9} ${y + r * 1.3}Z" fill="${color}"/><ellipse cx="${x - r * 0.35}" cy="${y - r * 0.45}" rx="${r * 0.16}" ry="${r * 0.3}" fill="#fff" opacity=".45" transform="rotate(24 ${x - r * 0.35} ${y - r * 0.45})"/>`;
const balloons = (w, h) => balloon(w * 0.1, h * 0.2, w * 0.1, "#CA1640") + balloon(w * 0.23, h * 0.09, w * 0.08, "#FFFFFF") + balloon(w * 0.9, h * 0.17, w * 0.11, "#CA1640") + balloon(w * 0.77, h * 0.08, w * 0.075, "#F48BA3");
/** A capulana hung behind them. */
const cloth = (w, h, i, ground, scale = 2) => { const id = `p${ids++}`; return `${printPattern(id, i, ground, scale)}<rect width="${w}" height="${h}" fill="url(#${id})"/>`; };
const disc = (w, h, color) => `<circle cx="${w / 2}" cy="${h * 0.46}" r="${w * 0.46}" fill="${color}"/>`;
const person = (draw) => (w, h, c) => at(w / 2, h * 0.36, draw(c), { s: w / 560 });

/** A Mozambican chapa from the side, a garland along it and tins on a string behind. */
const chapa = at(450, 600, `<path d="M-330 226Q-400 250-420 246" fill="none" stroke="#5B1B2A" stroke-width="5"/>${[[-352, 240], [-392, 252], [-424, 246]].map(([x, y], i) => `<rect x="${x - 13}" y="${y - 12}" width="26" height="30" rx="4" fill="${i % 2 ? "#CA1640" : "#FFFFFF"}" stroke="#5B1B2A" stroke-width="4" transform="rotate(${i * 25 - 20} ${x} ${y})"/>`).join("")}
<path d="M-330 210V-120Q-330-176-272-176H150Q196-176 226-138L306-18Q350-6 356 46V210Q356 226 340 226H-314Q-330 226-330 210Z" fill="#FFFFFF" stroke="#5B1B2A" stroke-width="10" stroke-linejoin="round"/>
<path d="M-330 60H354V118H-330Z" fill="#CA1640"/><path d="M-330 118H356V128H-330Z" fill="#F7B6C5"/>
${[[-292, 118], [-160, 118], [-28, 118]].map(([x, wd]) => `<rect x="${x}" y="-134" width="${wd}" height="126" rx="12" fill="#23242C"/><path d="M${x + 22} -14L${x + 62}-130H${x + 86}L${x + 46} -14Z" fill="#FFFFFF" opacity=".2"/>`).join("")}
<path d="M106-134H150Q172-134 190-108L250-18Q254-8 242-8H118Q106-8 106-20Z" fill="#23242C"/><path d="M98-140V216" stroke="#5B1B2A" stroke-width="5"/><path d="M62 24H88" stroke="#5B1B2A" stroke-width="8" stroke-linecap="round"/>
<circle cx="178" cy="-62" r="25" fill="#6E422B"/><path d="M150-8Q152-36 178-36T206-8Z" fill="#F7B6C5"/><path d="M152-66Q152-92 178-92T204-66Z" fill="#CA1640"/>
${[[-232, -78, 0], [-100, -76, 1], [32, -78, 2]].map(([x, y, i]) => `<circle cx="${x}" cy="${y + 14}" r="25" fill="${["#84522F", "#6E422B", "#7A4A2E"][i]}"/>${i === 1 ? `<path d="M${x - 26} ${y + 12}Q${x} ${y - 34} ${x + 26} ${y + 12}Q${x} ${y - 10} ${x - 26} ${y + 12}Z" fill="#17100E"/>` : `<path d="M${x - 27} ${y + 10}Q${x - 28} ${y - 28} ${x} ${y - 28}T${x + 27} ${y + 10}Q${x} ${y - 14} ${x - 27} ${y + 10}Z" fill="${i ? "#F48BA3" : "#17100E"}"/>`}`).join("")}
<rect x="336" y="42" width="26" height="40" rx="8" fill="#FFE3A3" stroke="#5B1B2A" stroke-width="5"/><rect x="318" y="180" width="50" height="34" rx="9" fill="#5B1B2A"/>
<rect x="-176" y="-232" width="250" height="60" rx="10" fill="#CA1640" stroke="#5B1B2A" stroke-width="7"/><text x="-51" y="-189" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-weight="800" font-size="40" letter-spacing="5" fill="#FFFFFF">MATOLA</text>
${[-206, 214].map((x) => `<circle cx="${x}" cy="222" r="62" fill="#23242C"/><circle cx="${x}" cy="222" r="28" fill="#F3C3CF"/><circle cx="${x}" cy="222" r="9" fill="#5B1B2A"/>`).join("")}`) + garland(COUPLES.vitana, Array.from({ length: 13 }, (_, i) => [138 + i * 40, 474 + Math.sin(((i % 4) / 4) * Math.PI) * 26]), 20);
const { mpingo, marfim, portas, album, revista, vitana, festa, capulana } = COUPLES;
const PICTURES = {
  "mpingo-capa": [1000, 1146, (w, h) => night(w, h) + lights(w, 60, 60, "#F5CB6B") + glow(w / 2, 440, 620, "#E0AE48", 0.7) + close(mpingo, w / 2, 470, 1.3)],
  "mpingo-noiva": [700, 870, (w, h) => plain(w, h, "#17130F", "#4A3717", "#B98A2C") + person(bride)(w, h, mpingo)],
  "mpingo-noivo": [700, 882, (w, h) => plain(w, h, "#2A2115", "#5A431B", "#D0A03A") + person(groom)(w, h, mpingo)],
  "mpingo-1": [900, 1350, (w, h) => night(w, h) + bay(w, h) + lights(w, 90, 70, "#F5CB6B") + together(mpingo, w / 2, 1260, 0.74)],
  "mpingo-2": [1000, 667, (w, h) => plain(w, h, "#0F0D10", "#2E2313", "#A87C26") + stars(w, h, 40, "#F3DFA6", 5) + ring(430, 350, 130) + ring(590, 370, 115, true)],
  "mpingo-3": [900, 1148, (w, h) => night(w, h, false) + lights(w, 70, 60, "#F5CB6B") + `<path d="M0 760H${w}V${h}H0Z" fill="#F0E2C2"/><path d="M0 760H${w}V790H0Z" fill="#D4AF37"/>` + candle(150, 770, 210, "#F6EBD3") + candle(235, 770, 140, "#F6EBD3") + candle(750, 770, 210, "#F6EBD3") + candle(665, 770, 140, "#F6EBD3") + cake(mpingo, 450, 730, 0.8)],
  "mpingo-4": [900, 1350, (w, h) => night(w, h) + bay(w, h) + together(mpingo, w / 2, 1240, 0.66, { back: true })],

  "marfim-capa": [1000, 1140, (w, h) => drapes(w, h) + garland(marfim, archPoints(500, h, 440, 50, 34), 44) + close(marfim, w / 2, 490, 1.18)],
  "marfim-noiva": [700, 875, (w, h) => plain(w, h, "#EBDDC2", "#D9C49C", "#FFFBF0") + person(bride)(w, h, marfim)],
  "marfim-noivo": [700, 900, (w, h) => plain(w, h, "#D5D9C2", "#B4BB99", "#FFFBF0") + person(groom)(w, h, marfim)],
  "marfim-historia": [1000, 1425, (w, h) => drapes(w, h) + garland(marfim, archPoints(500, 1330, 400, 110, 40), 44) + `<path d="M0 1290H${w}V${h}H0Z" fill="#DCCBAA"/>` + together(marfim, w / 2, 1350, 0.84)],
  "marfim-1": [900, 1212, (w, h) => drapes(w, h) + `<path d="M0 930H${w}V${h}H0Z" fill="#FFFDF8"/><path d="M0 930H${w}V950H0Z" fill="#D8C49A"/>` + cake(marfim, 450, 900, 1.15) + garland(marfim, [[90, 1000], [170, 1040], [260, 1055], [350, 1062], [450, 1066], [550, 1062], [640, 1055], [730, 1040], [810, 1000]], 40)],
  "marfim-2": [900, 1235, (w, h) => drapes(w, h) + `<path d="M0 1130H${w}V${h}H0Z" fill="#DCCBAA"/>` + garland(marfim, archPoints(450, 1160, 350, 80, 36), 38) + together(marfim, w / 2, 1180, 0.76, { back: true })],
  "marfim-3": [900, 1306, (w, h) => plain(w, h, "#F6EFDF", "#DDCBA5", "#FFFFFF") + bouquet(marfim, 450, 560, 3.1)],

  "portas-capa": [1000, 1425, (w, h) => garden(w, h) + garland(portas, archPoints(500, 1200, 420, 170, 40), 42) + together(portas, w / 2, 1330, 0.84)],
  "portas-historia": [1000, 1501, (w, h) => garden(w, h) + close(portas, w / 2, 660, 1.3)],
  "portas-noiva": [800, 918, (w, h) => plain(w, h, "#CFE6BD", "#8CBB79", "#FFFDE8") + at(w / 2, h * 0.4, bride(portas), { s: w / 640 })],
  "portas-noivo": [700, 888, (w, h) => plain(w, h, "#F3E3C6", "#D9C08F", "#FFFDF0") + person(groom)(w, h, portas)],

  "album-capa": [1000, 1200, (w, h) => lagoon(w, h) + palm(110, 900, 1.15, "#4E7467", 60) + together(album, 560, 1140, 0.76)],
  "album-noiva": [700, 888, (w, h) => plain(w, h, "#F9D9BD", "#EDAA85", "#FFF6E6") + person(bride)(w, h, album)],
  "album-noivo": [700, 886, (w, h) => plain(w, h, "#BFE0E2", "#7FB6BD", "#FFF9EA") + person(groom)(w, h, album)],
  "album-1": [1000, 750, (w, h) => lagoon(w, h) + tree(500, 700, 1.25, "#7A5A40", ["#5F8D70", "#74A183", "#8FB89A"]) + together(album, 500, 715, 0.4)],
  "album-2": [1000, 750, (w, h) => lagoon(w, h) + palm(890, 640, 0.9, "#4E7467", -70) + together(album, 460, 715, 0.45, { back: true })],
  "album-3": [800, 1120, (w, h) => plain(w, h, "#F7D6BC", "#E79C7A", "#FFF4E2") + `<ellipse cx="400" cy="850" rx="290" ry="30" fill="#000" opacity=".16"/><rect x="170" y="230" width="460" height="380" rx="46" fill="#8E3B34"/><rect x="198" y="258" width="404" height="350" rx="30" fill="#F6E1C4"/><rect x="198" y="258" width="404" height="60" rx="30" fill="#000" opacity=".06"/>` + ring(400, 560, 104, true) + `<path d="M150 600H650L628 820Q624 846 598 846H202Q176 846 172 820Z" fill="#A8483F"/><path d="M176 600Q400 560 624 600V626H176Z" fill="#FFF3DF"/><path d="M150 616H650L647 650H153Z" fill="#C15A4E"/><rect x="374" y="634" width="52" height="34" rx="10" fill="#F0CF7C"/>`],
  "album-4": [900, 959, (w, h) => lagoon(w, h) + palm(70, 760, 0.95, "#4E7467", 50) + close(album, w / 2 + 20, 400, 1.08)],

  "vitana-capa": [1000, 1250, (w, h) => blush(w, h) + garland(vitana, archPoints(500, h, 440, 60, 34), 42) + close(vitana, w / 2, 540, 1.2)],
  "vitana-noiva": [700, 875, (w, h) => plain(w, h, "#F9D3DC", "#EE9DB0", "#FFFFFF") + person(bride)(w, h, vitana)],
  "vitana-noivo": [700, 875, (w, h) => plain(w, h, "#D93A5E", "#A81036", "#F0708C") + person(groom)(w, h, vitana)],
  // The loose button of their story, sewn back on.
  "vitana-historia": [1000, 800, (w, h) => { const [def, fill] = inked(1, "#CA1640", 2.4, ["#F7B6C5", "#FFFFFF", "#8F1130"]); return plain(w, h, "#FFFFFF", "#F9D3DC", "#FFFFFF") + `<g transform="translate(0 -230)">${def}<path d="M0 0H330V1250H0Z" fill="${fill}"/><path d="M330 0H640V1250H330Z" fill="#FFFFFF"/><path d="M330 0V1250M640 0V1250" stroke="#E7A9B8" stroke-width="5"/><path d="M356 0V1250M614 0V1250" stroke="#E7A9B8" stroke-width="5" stroke-dasharray="24 16"/>${[200, 1060].map((y) => `<circle cx="485" cy="${y}" r="74" fill="#F9D3DC" stroke="#C98593" stroke-width="6"/><circle cx="485" cy="${y}" r="52" fill="none" stroke="#C98593" stroke-width="4"/><path d="M462 ${y - 22}L508 ${y + 22}M508 ${y - 22}L462 ${y + 22}" stroke="#C98593" stroke-width="9" stroke-linecap="round"/>`).join("")}<ellipse cx="497" cy="648" rx="172" ry="166" fill="#000" opacity=".1"/><circle cx="485" cy="630" r="166" fill="#CA1640"/><circle cx="485" cy="630" r="166" fill="none" stroke="#8F1130" stroke-width="8"/><circle cx="485" cy="630" r="118" fill="none" stroke="#8F1130" stroke-width="7"/><path d="M372 540A146 146 0 0 1 470 484" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" opacity=".5"/>${[[445, 590], [525, 590], [445, 670], [525, 670]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#5B0A1F"/>`).join("")}<path d="M445 590L525 670M525 590L445 670" stroke="#FFFFFF" stroke-width="13" stroke-linecap="round"/><path d="M525 670C600 760 480 860 560 940S760 940 740 820 600 760 640 660 760 520 806 468" fill="none" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round"/><path d="M525 670C600 760 480 860 560 940S760 940 740 820 600 760 640 660 760 520 806 468" fill="none" stroke="#CA1640" stroke-width="12" stroke-linecap="round"/><path d="M786 492L938 262Q952 248 944 270L816 510Q796 528 786 492Z" fill="#B9BEC9" stroke="#6C7280" stroke-width="5" stroke-linejoin="round"/><path d="M800 494L826 456" stroke="#4B505C" stroke-width="8" stroke-linecap="round"/></g>`; }],
  "vitana-1": [900, 1125, (w, h) => blush(w, h) + `<path d="M0 1000H${w}V${h}H0Z" fill="#F0A9B9"/>` + garland(vitana, archPoints(450, 1020, 340, 70, 36), 36) + together(vitana, w / 2, 1050, 0.68, { back: true })],
  "vitana-2": [900, 1125, (w, h) => { const [def, fill] = inked(1, "#CA1640", 2.1, ["#F7B6C5", "#FFFFFF", "#8F1130"]); return `${def}<rect width="${w}" height="${h}" fill="${fill}"/><circle cx="470" cy="560" r="350" fill="#FFF4F6"/>` + ring(385, 590, 150) + ring(560, 615, 132, true); }],
  "vitana-3": [900, 1125, (w, h) => blush(w, h) + bouquet(vitana, 450, 500, 2.9)],
  // The chapa of their story, dressed for the day.
  "vitana-4": [900, 1125, (w, h) => plain(w, h, "#F9D3DC", "#EE9DB0", "#FFFFFF") + `<path d="M0 850H${w}V${h}H0Z" fill="#C98593"/><path d="M0 850H${w}V868H0Z" fill="#FFFFFF" opacity=".7"/><path d="M40 990H210M365 990H535M690 990H860" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" opacity=".7"/>` + chapa],

  "capulana-capa": [1000, 1000, (w, h) => plain(w, h, "#FCE3B0", "#F2B14E", "#FFF9E8") + close(capulana, w / 2, 430, 1.15)],
  "capulana-noiva": [700, 875, (w, h) => cloth(w, h, 0, "#27318B") + disc(w, h, "#F8CE7C") + person(bride)(w, h, capulana)],
  "capulana-noivo": [700, 875, (w, h) => cloth(w, h, 1, "#C93A1C") + disc(w, h, "#F8CE7C") + person(groom)(w, h, capulana)],
  "capulana-historia": [1000, 1250, (w, h) => lagoon(w, h) + palm(120, 960, 1.15, "#3F6B5C", 60) + together(capulana, 560, 1190, 0.78)],
  "capulana-1": [900, 900, (w, h) => plain(w, h, "#F7D79A", "#E9A948", "#FFF3D6") + `<path d="M0 690H${w}V${h}H0Z" fill="#8A4B25"/><path d="M0 690H${w}V716H0Z" fill="#6E3819"/>` + [["#C93A1C", 1], ["#27318B", 2], ["#F4A91F", -1], ["#C93A1C", 3], ["#27318B", 0]].map(([ground, i], k) => { const id = `f${ids++}`, y = 590 - k * 100, x = [120, 150, 132, 164, 140][k]; return `${i < 0 ? "" : printPattern(id, i, ground, 1.1)}<rect x="${x}" y="${y}" width="620" height="100" rx="50" fill="${ground}"/>${i < 0 ? "" : `<rect x="${x}" y="${y}" width="620" height="100" rx="50" fill="url(#${id})"/>`}<path d="M${x + 60} ${y + 50}H${x + 620}" stroke="#000" stroke-opacity=".28" stroke-width="7"/><path d="M${x + 50} ${y + 97}H${x + 580}" stroke="#000" stroke-opacity=".3" stroke-width="6"/>`; }).join("")],
  "capulana-2": [900, 900, (w, h) => plain(w, h, "#FCE3B0", "#F2B14E", "#FFF9E8") + bouquet(capulana, 450, 380, 2.4)],
  "capulana-3": [900, 900, (w, h) => cloth(w, h, 2, "#27318B", 2.4) + `<circle cx="450" cy="450" r="330" fill="#FFF6E3"/>` + ring(385, 470, 130) + ring(545, 490, 115, true)],
  "capulana-4": [900, 900, (w, h) => { const id = `f${ids++}`; return lagoon(w, h) + `${printPattern(id, 0, "#27318B", 0.9)}<path d="M452 130Q720 300 700 520L330 545Q440 360 452 130Z" fill="url(#${id})"/><path d="M452 110L330 600" stroke="#5B3014" stroke-width="13" stroke-linecap="round"/><path d="M190 575Q450 625 740 560Q700 690 600 700H330Q240 690 190 575Z" fill="#7A3A17"/><path d="M190 575Q450 625 740 560L730 590Q450 652 202 604Z" fill="#F4A91F"/><path d="M130 712Q290 690 450 712T790 708" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/>` + palm(90, 880, 1.05, "#3F6B5C", 60); }],

  "public/demo-art/chamucas": [900, 900, (w, h) => { const [def, fill] = inked(2, "#CA1640", 1.7, DEEP); const chamuca = (x, y, r, s = 1) => at(x, y, `<path d="M0-112Q8-112 14-102L112 66Q118 82 100 84H-100Q-118 82-112 66L-14-102Q-8-112 0-112Z" fill="#D98B33" stroke="#9A5416" stroke-width="7" stroke-linejoin="round"/><path d="M-70 58L0-62L70 58" fill="none" stroke="#F0B765" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-30" cy="42" r="6" fill="#9A5416" opacity=".6"/><circle cx="26" cy="22" r="8" fill="#9A5416" opacity=".5"/><circle cx="4" cy="52" r="5" fill="#9A5416" opacity=".6"/>`, { r, s }); return `${def}<rect width="${w}" height="${h}" fill="${fill}"/><circle cx="460" cy="470" r="392" fill="#000" opacity=".18"/><circle cx="450" cy="450" r="392" fill="#FFFFFF"/><circle cx="450" cy="450" r="306" fill="#FDF1F3" stroke="#F3C3CF" stroke-width="6"/>` + chamuca(320, 330, -24) + chamuca(560, 320, 32) + chamuca(290, 545, 74) + chamuca(600, 555, -66) + chamuca(445, 470, 6, 1.12) + `<ellipse cx="450" cy="668" rx="92" ry="62" fill="#FFFFFF" stroke="#F3C3CF" stroke-width="6"/><ellipse cx="450" cy="664" rx="70" ry="44" fill="#CA1640"/><path d="M412 654Q440 634 478 648" fill="none" stroke="#F48BA3" stroke-width="8" stroke-linecap="round"/>`; }],

  // Vitana Aniversários' demo: someone's birthday, no one's wedding.
  "public/demo-art/aniversariante": [1000, 1000, (w, h) => blush(w, h) + balloons(w, h) + at(w / 2, 440, bride({ ...festa, cloth: 2, inks: DEEP }, { flowers: false, tilt: -4 }), { s: 1.45 })],
  "public/demo-art/bolo-velas": [900, 1125, (w, h) => plain(w, h, "#CA1640", "#8F1130", "#F0607F") + candle(400, 460, 90, "#FFFFFF") + candle(450, 460, 120, "#F9DCE3") + candle(500, 460, 90, "#FFFFFF") + cake(festa, 450, 880, 1.05) + ((([def, fill]) => `${def}<path d="M0 985H${w}V${h}H0Z" fill="${fill}"/><path d="M0 985H${w}" stroke="#FFFFFF" stroke-width="8"/>`)(inked(2, "#CA1640", 1.5, DEEP)))],
  "public/demo-art/baloes": [900, 1125, (w, h) => blush(w, h) + balloon(250, 420, 150, "#CA1640") + balloon(640, 340, 165, "#F48BA3") + balloon(450, 620, 160, "#8F1130") + balloon(740, 700, 110, "#CA1640") + balloon(170, 760, 100, "#F7B6C5")],

  // The photo cover of a real invitation without a photo (HeroCover): a wedding or a birthday, so nobody and nothing of either.
  "public/demo-art/luzes": [1200, 1600, (w, h) => sky(w, h, "#1C1520", "#4A2D33", "#8A5440", "#C98B5E") + stars(w, h * 0.45, 60, "#F8E3B8") + glow(w / 2, h, w * 0.8, "#F6C58A", 0.55) + `<path d="M0 1330Q300 1220 620 1310T1200 1270V1600H0Z" fill="#3A2329"/><path d="M0 1430Q360 1340 740 1420T1200 1390V1600H0Z" fill="#26171D"/>` + many(5, (i) => lights(w, 110 + i * 190, i % 2 ? 40 : 70, "#FFD58A"))],
  // The wedding ads' couple, wide (marketing/anuncios).
  "marketing/anuncios/casal": [1200, 600, (w, h) => drapes(w, h) + garland(marfim, archPoints(600, 660, 500, -190, 40), 36) + close(marfim, 600, 260, 0.64)],

  // The names are written over the lower half, in white.
  "revista-capa": [1200, 1700, (w, h) => sunset(w, h) + palm(110, 1420, 1.75, "#1F0912", -40) + palm(1120, 1400, 1.45, "#1F0912", 30) + together(revista, w / 2, 1590, 0.86) + shade(w, h, 0.42, 0.62, "#1C070F", 0.72)],
  "revista-noiva": [747, 996, (w, h) => plain(w, h, "#EDC3AE", "#C9705E", "#FCE9DA") + person(bride)(w, h, revista)],
  "revista-noivo": [747, 996, (w, h) => plain(w, h, "#E9DDD0", "#C8AE9A", "#FFF8F0") + person(groom)(w, h, revista)],
  "revista-historia": [1200, 900, (w, h) => sunset(w, h) + palm(150, 720, 0.95, "#1F0912", 60) + close(revista, w / 2, 400, 1)],
  "revista-1": [1200, 800, (w, h) => sunset(w, h) + palm(1040, 640, 0.9, "#1F0912", -60) + together(revista, 520, 770, 0.52, { back: true })],
  "revista-2": [900, 1200, (w, h) => plain(w, h, "#F1DCCF", "#CE8B79", "#FFF6EE") + bouquet(revista, 450, 510, 2.9)],
  "revista-3": [1200, 800, (w, h) => plain(w, h, "#7A2230", "#3B0F1A", "#C9585A") + ring(520, 420, 150) + ring(705, 440, 132, true)],
  "revista-4": [1200, 800, (w, h) => sky(w, h, "#3B1220", "#7A2430") + lights(w, 60, 60, "#F8CF97") + lights(w, 10, 40, "#F8CF97") + `<path d="M0 620H${w}V${h}H0Z" fill="#FBF3EC"/><path d="M0 620H${w}V642H0Z" fill="#E3C9BC"/>` + candle(180, 630, 200, "#FBF3EC") + candle(270, 630, 130, "#FBF3EC") + candle(1020, 630, 200, "#FBF3EC") + candle(930, 630, 130, "#FBF3EC") + cake(revista, 600, 600, 0.74)],
};

mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
await Promise.all(Object.entries(PICTURES).filter(([name]) => !only.length || only.includes(name.includes("/") ? name : name.split("-")[0])).map(([name, [w, h, draw]]) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${draw(w, h)}</svg>`))
    .flatten({ background: "#fff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${name.includes("/") ? name : `${OUT}/${name}`}.jpg`)));
