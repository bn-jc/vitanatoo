/**
 * Draws the "Futebol" demo's pictures: public/demo-art/futebol/{name}.jpg.
 * A boy and a team of our own: no club's shirt, crest or player.
 *   node scripts/demo-futebol.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = process.env.OUT ?? "public/demo-art/futebol";
const BLUE = "#1238C9", DEEP = "#0B2690", GRASS = "#0A7A3F", MOWN = "#0B8A47", WHITE = "#FFFFFF", INK = "#14161F", GOLD = "#F5B91F", SUN = "#FFD66B";
const SKIN = "#7A4A2E", SHADE = "#643A22", HAIR = "#17100D";

const at = (x, y, body, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let ids = 0;
const penta = (r, turn = -90) => Array.from({ length: 5 }, (_, i) => { const a = ((turn + i * 72) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; });
/** A ball 100 across the radius. */
const ball = () => {
  const id = `b${ids++}`, inner = penta(34), mid = penta(68);
  return `<clipPath id="${id}"><circle r="100"/></clipPath><g clip-path="url(#${id})"><circle r="100" fill="${WHITE}"/><path d="M100 0A100 100 0 0 1-60 80Q60 70 72-70Q100-40 100 0Z" fill="#D8DCE6"/>
  <polygon points="${inner.map((p) => p.join()).join(" ")}" fill="${INK}"/>${inner.map(([x, y], i) => `<path d="M${x} ${y}L${mid[i].join(" ")}" stroke="${INK}" stroke-width="5"/>`).join("")}
  ${mid.map(([x, y], i) => { const [nx, ny] = mid[(i + 1) % 5]; const mx = (x + nx) * 0.72, my = (y + ny) * 0.72; return `<path d="M${x} ${y}L${mx} ${my}L${nx} ${ny}" fill="none" stroke="${INK}" stroke-width="5"/>`; }).join("")}
  ${penta(102).map(([x, y], i) => `<polygon points="${penta(36, 90 + i * 72).map(([a, b]) => `${a + x},${b + y}`).join(" ")}" fill="${INK}"/>`).join("")}</g><circle r="100" fill="none" stroke="${INK}" stroke-width="5"/>`;
};
const pitch = (w, y, h, n = 6) => `<rect y="${y}" width="${w}" height="${h}" fill="${GRASS}"/>${many(Math.ceil(n / 2), (i) => `<rect y="${y + (i * 2 * h) / n}" width="${w}" height="${h / n}" fill="${MOWN}"/>`)}`;
const crowd = (w, h, base) => { const d = dice(9); return `<rect width="${w}" height="${h}" fill="${base}"/>${many(Math.round((w * h) / 2600), () => `<circle cx="${(d() * w).toFixed(0)}" cy="${(d() * h).toFixed(0)}" r="${(12 + d() * 9).toFixed(0)}" fill="${[WHITE, "#8FA5F5", "#0A2178", GOLD][Math.floor(d() * 4)]}" opacity="${(0.12 + d() * 0.25).toFixed(2)}"/>`)}`; };
const lights = (x, y, s) => at(x, y, `<path d="M-6 0H6V600H-6Z" fill="${DEEP}"/><rect x="-90" y="-70" width="180" height="84" rx="10" fill="${DEEP}"/>${many(8, (i) => `<circle cx="${-63 + (i % 4) * 42}" cy="${-48 + (i >> 2) * 38}" r="14" fill="#FFF6D6"/>`)}<circle cy="-28" r="200" fill="#FFF6D6" opacity=".12"/>`, s);
const net = (w, h, gap, colour = WHITE, o = 0.5) => `<g stroke="${colour}" stroke-width="4" opacity="${o}">${many(Math.ceil((w + h) / gap), (i) => `<path d="M${i * gap} 0L${i * gap - h} ${h}M${i * gap - h} 0L${i * gap} ${h}"/>`)}</g>`;

/** Him, from the waist up, the ball held over his shoulder. His face is around 0,0. */
const boy = `
  <path d="M-330 640Q-350 330-190 262L-80 226H80L190 262Q350 330 330 640Z" fill="${BLUE}"/>
  <path d="M190 262Q350 330 330 640H236Q260 380 150 250Z" fill="${DEEP}"/>
  <path d="M-330 470Q-326 408-306 366L-214 402Q-236 440-240 500ZM330 470Q326 408 306 366L214 402Q236 440 240 500Z" fill="${WHITE}"/>
  <path d="M-96 222Q0 350 96 222L70 208H-70Z" fill="${WHITE}"/>
  <path d="M-66 120V220Q0 306 66 220V120Z" fill="${SKIN}"/><path d="M-64 158Q0 226 64 158V200Q0 250-64 200Z" fill="${SHADE}"/>
  <text x="0" y="560" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-weight="800" font-size="210" fill="${WHITE}">8</text>
  <path d="M-156-24Q-196-34-190 18Q-182 60-148 50ZM156-24Q196-34 190 18Q182 60 148 50Z" fill="${SKIN}"/><path d="M-176-4Q-162 6-164 30M176-4Q162 6 164 30" fill="none" stroke="${SHADE}" stroke-width="7" stroke-linecap="round"/>
  <path d="M-158-60Q-164 70-108 132Q-54 178 0 178Q54 178 108 132Q164 70 158-60Q150-190 0-190Q-150-190-158-60Z" fill="${SKIN}"/>
  <path d="M-164-34Q-186-236 0-240Q186-236 164-34Q148-52 146-96Q92-128 0-128Q-92-128-146-96Q-148-52-164-34Z" fill="${HAIR}"/>
  <path d="M-150-190Q-120-262 0-266Q120-262 150-190Q90-226 0-226Q-90-226-150-190Z" fill="#251A15"/>
  <path d="M-96-56Q-66-78-36-60M96-56Q66-78 36-60" fill="none" stroke="${HAIR}" stroke-width="13" stroke-linecap="round"/>
  <ellipse cx="-64" cy="-8" rx="19" ry="25" fill="${INK}"/><ellipse cx="64" cy="-8" rx="19" ry="25" fill="${INK}"/><circle cx="-57" cy="-17" r="7" fill="${WHITE}"/><circle cx="71" cy="-17" r="7" fill="${WHITE}"/>
  <ellipse cx="-104" cy="44" rx="27" ry="16" fill="#B4553C" opacity=".45"/><ellipse cx="104" cy="44" rx="27" ry="16" fill="#B4553C" opacity=".45"/>
  <path d="M-15 32Q0 46 15 32" fill="none" stroke="${SHADE}" stroke-width="9" stroke-linecap="round"/>
  <path d="M-72 68Q0 92 72 68Q62 140 0 142Q-62 140-72 68Z" fill="#4A1712"/><path d="M-60 74Q0 92 60 74Q58 92 50 98Q0 108-50 98Q-58 92-60 74Z" fill="${WHITE}"/><path d="M-32 130Q0 106 32 130Q16 142 0 142Q-16 142-32 130Z" fill="#D8604E"/>`;
const holding = `${at(292, 70, ball(), 1.18, 18)}<path d="M330 640Q440 470 412 210Q404 150 366 160Q336 172 346 236Q352 350 262 420Z" fill="${SKIN}"/><path d="M262 420L330 640Q386 552 404 440L336 346Q312 386 262 420Z" fill="${BLUE}"/><path d="M336 346L404 440L412 396L342 316Z" fill="${WHITE}"/>${many(4, (i) => `<rect x="${318 + i * 27}" y="${148 - (i % 3) * 8}" width="24" height="66" rx="12" fill="${SKIN}" stroke="${SHADE}" stroke-width="4" transform="rotate(${-14 + i * 6} ${330 + i * 27} 180)"/>`)}`;

const boot = `<path d="M-170-150L-60-160Q-30-60 60-20Q190 20 200 90V120H-190Q-210-20-170-150Z" fill="${GOLD}"/><path d="M-190 120H200V96Q60 110-196 60Z" fill="${INK}"/><path d="M-170-150L-60-160L-50-128L-178-116Z" fill="${WHITE}"/>
  <path d="M-30-88L-66-60M0-54L-36-22M36-28L4 8" stroke="${WHITE}" stroke-width="13" stroke-linecap="round"/>${at(-104, 2, `<path d="M0-46L13-16L46-14L20 7L30 39L0 21L-30 39L-20 7L-46-14L-13-16Z" fill="${WHITE}"/>`)}${[-160, -90, 60, 130].map((x) => `<rect x="${x}" y="118" width="32" height="34" rx="6" fill="${INK}"/>`).join("")}`;
const cup = `<path d="M-120-190H-200Q-230-20-86 0M120-190H200Q230-20 86 0" fill="none" stroke="${GOLD}" stroke-width="30"/><path d="M-142-230H142Q150 20 34 70V150H-34V70Q-150 20-142-230Z" fill="${GOLD}"/><path d="M60-230H142Q150 20 34 70V150H10V60Q80 0 60-230Z" fill="#CE9410"/><path d="M-100-200Q-100-60-50-4" stroke="${WHITE}" stroke-width="16" stroke-linecap="round" fill="none" opacity=".7"/><path d="M-100 150H100V196H-100Z" fill="#CE9410"/><path d="M-140 196H140V262H-140Z" fill="${INK}"/><path d="M0-150L22-104L72-98L36-62L44-12L0-36L-44-12L-36-62L-72-98L-22-104Z" fill="${WHITE}"/>`;
const paper = (w, h, n, seed) => { const d = dice(seed); return many(n, () => `<rect x="${(d() * w).toFixed(0)}" y="${(d() * h).toFixed(0)}" width="24" height="12" rx="2" fill="${[WHITE, GOLD, "#8FA5F5"][Math.floor(d() * 3)]}" transform="rotate(${(d() * 180).toFixed(0)} ${(d() * w).toFixed(0)} ${(d() * h).toFixed(0)})" opacity=".9"/>`); };

const PICTURES = {
  craque: [1000, 1250, (w) => `${crowd(w, 900, "#2A4FE0")}${lights(130, 150, 0.9)}${lights(880, 190, 0.8)}${pitch(w, 880, 370, 4)}<rect y="872" width="${w}" height="16" fill="${WHITE}"/>${at(470, 600, boy + holding, 1.02)}`],
  bola: [900, 1200, (w, h) => `${pitch(w, 0, h, 8)}<g fill="none" stroke="${WHITE}" stroke-width="16"><circle cx="450" cy="600" r="330"/><path d="M0 600H${w}"/></g><ellipse cx="480" cy="800" rx="190" ry="34" fill="#000" opacity=".22"/>${at(450, 600, ball(), 2, -12)}`],
  taca: [900, 1200, (w, h) => `${crowd(w, h, BLUE)}${paper(w, h, 70, 21)}${at(450, 610, cup, 1.5)}`],
  chuteiras: [900, 1200, (w, h) => `<rect width="${w}" height="${h}" fill="${SUN}"/><circle cx="450" cy="560" r="360" fill="#FFE59E"/>${pitch(w, 860, 340, 4)}<rect y="852" width="${w}" height="14" fill="${WHITE}"/>${at(560, 560, boot, 1.25, -16)}${at(390, 830, boot, 1.5, 0)}`],
  golo: [900, 1200, (w) => `${crowd(w, 900, DEEP)}<g transform="translate(0 200)">${net(w + 700, 720, 74)}</g><path d="M60 940V200H840V940" fill="none" stroke="${WHITE}" stroke-width="30" stroke-linejoin="round"/>${pitch(w, 930, 270, 4)}<rect y="924" width="${w}" height="14" fill="${WHITE}"/>${at(620, 420, ball(), 1.15, 24)}<path d="M150 1080Q230 760 480 520" fill="none" stroke="${WHITE}" stroke-width="12" stroke-dasharray="4 34" stroke-linecap="round"/>`],
};

mkdirSync(OUT, { recursive: true });
await Promise.all(Object.entries(PICTURES).map(([name, [w, h, draw]]) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${draw(w, h)}</svg>`))
    .flatten({ background: "#fff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`)));
