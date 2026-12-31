/**
 * Draws the "Boneca" demo's pictures: public/demo-art/boneca/{name}.jpg.
 * A girl of our own and her things: never a brand's doll.
 *   npx tsx scripts/demo-boneca.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { printPattern } from "../src/components/invite/cloth/prints.ts";

const OUT = process.env.OUT ?? "public/demo-art/boneca";
const PINK = "#CC1862", ROSE = "#F58DB8", SATIN = "#FFD3E4", WHITE = "#FFFFFF", PLUM = "#3A0B24", SKIN = "#8A5535", SHADE = "#6B3E25", HAIR = "#1C100C", GOLD = "#F2B53A";
const at = (x, y, body, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const HEART = "M0 46C-60 8-52-44-20-44C-6-44 0-32 0-24C0-32 6-44 20-44C52-44 60 8 0 46Z";
const bow = (a, b) => `<path d="M0 0C-40-52-104-50-108-14C-110 26-50 36 0 0C40-52 104-50 108-14C110 26 50 36 0 0Z" fill="${a}"/><path d="M-6 0C-34-22-70-26-82-10C-64 12-30 14-6 0ZM6 0C34-22 70-26 82-10C64 12 30 14 6 0Z" fill="${b}"/><rect x="-18" y="-20" width="36" height="38" rx="12" fill="${a}"/>`;
const sparkle = (x, y, s, colour = WHITE) => at(x, y, `<path d="M0-40Q5-5 40 0Q5 5 0 40Q-5 5-40 0Q-5-5 0-40Z" fill="${colour}"/>`, s);
const rays = (w, h, cx, cy, a, b, n = 18) => `<rect width="${w}" height="${h}" fill="${a}"/>${many(n, (i) => { const t = (i / n) * Math.PI * 2, u = t + Math.PI / n, R = 2000; return `<path d="M${cx} ${cy}L${(cx + Math.cos(t) * R).toFixed(0)} ${(cy + Math.sin(t) * R).toFixed(0)}L${(cx + Math.cos(u) * R).toFixed(0)} ${(cy + Math.sin(u) * R).toFixed(0)}Z" fill="${b}"/>`; })}`;

const curls = (cx, cy, r, n, seed) => { const d = dice(seed); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${HAIR}"/>${many(n, (i) => { const a = (i / n) * Math.PI * 2; return `<circle cx="${(cx + Math.cos(a) * r * 0.92).toFixed(0)}" cy="${(cy + Math.sin(a) * r * 0.92).toFixed(0)}" r="${(r * (0.24 + d() * 0.1)).toFixed(0)}" fill="${HAIR}"/>`; })}`; };
const eye = `<path d="M-30 4Q0-40 32 0Q26 30 0 32Q-24 30-30 4Z" fill="${WHITE}"/><ellipse cx="2" cy="4" rx="18" ry="23" fill="#3A1A0E"/><circle cx="8" cy="-5" r="7" fill="${WHITE}"/><path d="M-36 8Q0-46 38 0L50-10M34-6L48-22M-34 6Q0-38 36 0" fill="none" stroke="${HAIR}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Her head, its middle at 0,0 and about 320 wide; `eyes` in place of her own. */
const head = (eyes) => `
  ${curls(-190, -150, 104, 16, 3)}${curls(190, -150, 104, 16, 7)}
  ${at(-128, -178, bow(PINK, ROSE), 0.8, -28)}${at(128, -178, bow(PINK, ROSE), 0.8, 28)}
  <path d="M-120-60V-196H120V-60Z" fill="${SKIN}"/><path d="M-160-50Q-166 80-108 136Q-56 182 0 182Q56 182 108 136Q166 80 160-50Q150-190 0-190Q-150-190-160-50Z" fill="${SKIN}"/>
  <path d="M-162-26Q-190-214 0-218Q190-214 162-26Q152-92 108-124Q50-150 0-196Q-50-150-108-124Q-152-92-162-26Z" fill="${HAIR}"/>
  <circle cx="-160" cy="66" r="12" fill="${GOLD}"/><circle cx="160" cy="66" r="12" fill="${GOLD}"/>
  <ellipse cx="-104" cy="58" rx="28" ry="17" fill="${ROSE}" opacity=".5"/><ellipse cx="104" cy="58" rx="28" ry="17" fill="${ROSE}" opacity=".5"/>
  ${eyes ?? `${at(68, 0, eye)}${at(-68, 0, `<g transform="scale(-1 1)">${eye}</g>`)}<path d="M-100-54Q-70-74-42-58M100-54Q70-74 42-58" fill="none" stroke="${HAIR}" stroke-width="10" stroke-linecap="round"/>`}
  <path d="M-14 46Q0 58 14 46" fill="none" stroke="${SHADE}" stroke-width="8" stroke-linecap="round"/>
  <path d="M-56 84Q0 104 56 84Q46 140 0 142Q-46 140-56 84Z" fill="#7A1436"/><path d="M-47 90Q0 106 47 90Q42 106 0 108Q-42 106-47 90Z" fill="${WHITE}"/>`;
const body = `
  <path d="M-128 330Q-196 420-206 640H-140L-104 400ZM128 330Q196 420 206 640H140L104 400Z" fill="${SKIN}"/>
  <path d="M-52 130V250Q0 296 52 250V130Z" fill="${SKIN}"/><path d="M-50 176Q0 226 50 176V206Q0 250-50 206Z" fill="${SHADE}"/>
  <path d="M-150 316Q-100 262-52 248Q0 300 52 248Q100 262 150 316L132 470H-132Z" fill="${SKIN}"/>
  <path d="M-116 300Q-60 372 0 340Q60 372 116 300L130 470H-130Z" fill="${PINK}"/><path d="M-130 470H130Q250 560 262 700H-262Q-250 560-130 470Z" fill="url(#cloth)"/>
  <path d="M-164 322Q-190 262-132 262Q-84 268-104 330Q-134 350-164 322ZM164 322Q190 262 132 262Q84 268 104 330Q134 350 164 322Z" fill="${PINK}"/>
  ${at(0, 474, bow(WHITE, SATIN), 0.92)}
  ${many(9, (i) => { const a = (i / 8 - 0.5) * 2; return `<circle cx="${(a * 66).toFixed(0)}" cy="${(284 - a * a * 32).toFixed(0)}" r="12" fill="${[GOLD, WHITE, "#1F9E8F", WHITE][i % 4]}"/>`; })}`;

/** The rag doll her grandmother sewed: wool plaits, buttons and capulana. */
const plait = (f) => `<g transform="scale(${f} 1)">${many(5, (i) => `<ellipse cx="${112 + i * 7}" cy="${-150 + i * 42}" rx="25" ry="27" fill="${HAIR}"/>`)}<path d="M112 46H168" stroke="${GOLD}" stroke-width="16" stroke-linecap="round"/><ellipse cx="146" cy="70" rx="20" ry="24" fill="${HAIR}"/></g>`;
const button = (x) => `<circle cx="${x}" cy="-140" r="17" fill="${PLUM}"/><path d="M${x - 6}-146L${x + 6}-134M${x + 6}-146L${x - 6}-134" stroke="${WHITE}" stroke-width="4"/>`;
const ragdoll = `
  <path d="M-62 190L-74 318M62 190L74 318" stroke="${SKIN}" stroke-width="50" stroke-linecap="round"/><path d="M-100 330H-46M46 330H100" stroke="${GOLD}" stroke-width="36" stroke-linecap="round"/>
  <path d="M-70 10L-172 96M70 10L172 96" stroke="${SKIN}" stroke-width="44" stroke-linecap="round"/>
  <path d="M-66-24H66L84 70L166 236H-166L-84 70Z" fill="url(#cloth)"/><path d="M-86 58H86V88H-86Z" fill="${GOLD}"/><path d="M-160 222H160" stroke="${WHITE}" stroke-width="6" stroke-dasharray="17 12"/>
  ${plait(1)}${plait(-1)}<circle cy="-140" r="122" fill="${SKIN}"/><path d="M-122-148Q-128-268 0-268Q128-268 122-148Q74-216 0-216Q-74-216-122-148Z" fill="${HAIR}"/>
  <path d="M-128-176Q-116-282 0-282Q116-282 128-176Q70-238 0-238Q-70-238-128-176Z" fill="url(#wrap)"/>${button(-44)}${button(44)}
  <path d="M-38-96Q0-62 38-96" fill="none" stroke="#7A1436" stroke-width="9" stroke-linecap="round" stroke-dasharray="13 9"/><circle cx="-76" cy="-104" r="17" fill="${ROSE}" opacity=".6"/><circle cx="76" cy="-104" r="17" fill="${ROSE}" opacity=".6"/>`;

const lens = (x) => at(x, 6, `<path d="${HEART}" fill="${PLUM}" stroke="${WHITE}" stroke-width="16" stroke-linejoin="round"/><path d="M-28-12Q-28-26-16-26" fill="none" stroke="${WHITE}" stroke-width="8" stroke-linecap="round"/>`, 1.24);
const shades = `<path d="M-20-6Q0-20 20-6" fill="none" stroke="${WHITE}" stroke-width="13"/>${lens(-74)}${lens(74)}`;
const drip = (w, h, colour) => { const s = w / 8; return `<path d="M${-w / 2} 0H${w / 2}V${h}${many(8, (i) => `v${i % 2 ? 34 : 12}a${s / 2} ${s / 2} 0 0 1${-s} 0v${i % 2 ? -34 : -12}`)}Z" fill="${colour}"/>`; };
const cake = `
  <path d="M-300 330H300L250 380H-250Z" fill="${WHITE}"/><rect x="-250" y="130" width="500" height="206" rx="18" fill="${SATIN}"/>${at(0, 126, drip(500, 44, PINK))}
  <rect x="-180" y="-60" width="360" height="196" rx="16" fill="${WHITE}"/>${at(0, -64, drip(360, 40, ROSE))}
  ${many(7, (i) => `<circle cx="${-216 + i * 72}" cy="300" r="15" fill="${WHITE}"/>`)}
  <rect x="-13" y="-170" width="26" height="112" rx="6" fill="${PINK}"/><path d="M-13-140L13-158M-13-104L13-122" stroke="${WHITE}" stroke-width="9"/><path d="M0-250C28-214 28-182 0-178C-28-182-28-214 0-250Z" fill="${GOLD}"/>
  ${at(0, 40, bow(PINK, ROSE), 0.9)}`;
const balloon = (x, y, s, fill, r = 0) => at(x, y, `<path d="M0 150Q30 300-20 520" fill="none" stroke="${WHITE}" stroke-width="5"/><path d="M0 130C-96 90-128-10-104-76Q-76-140 0-140Q76-140 104-76C128-10 96 90 0 130L18 152H-18Z" fill="${fill}"/><path d="M-66-62Q-58-98-28-106" fill="none" stroke="${WHITE}" stroke-width="13" stroke-linecap="round" opacity=".75"/>`, s, r);

const PICTURES = {
  kiara: [1000, 1250, (w, h) => `${rays(w, h, 500, 560, SATIN, "#FFC2DA")}${at(500, 560, body + head(), 1.16)}${sparkle(130, 640, 1)}${sparkle(880, 700, 1.3)}${sparkle(800, 130, 0.8)}`],
  oculos: [900, 900, (w, h) => `${rays(w, h, 450, 450, ROSE, "#F77FAF")}${at(450, 500, body + head(shades), 1.45)}${sparkle(110, 720, 1)}${sparkle(810, 760, 1.2)}`],
  pano: [900, 900, (w, h) => `<rect width="${w}" height="${h}" fill="${SATIN}"/>${many(6, (i) => many(6, (j) => ((i + j) % 2 ? `<rect x="${i * 150}" y="${j * 150}" width="150" height="150" fill="#FFC2DA"/>` : "")))}${at(450, 440, ragdoll, 1.16, -5)}`],
  bolo: [900, 900, (w, h) => `<rect width="${w}" height="${h}" fill="${PINK}"/><circle cx="450" cy="470" r="390" fill="#D93A7C"/>${at(450, 470, cake, 1.05)}${sparkle(130, 200, 1)}${sparkle(780, 260, 1.3)}`],
  baloes: [900, 900, (w, h) => `<rect width="${w}" height="${h}" fill="${ROSE}"/>${balloon(250, 470, 1.15, WHITE, -6)}${balloon(660, 520, 1.2, PINK, 7)}${balloon(450, 300, 1.35, SATIN)}${sparkle(120, 170, 1.1)}${sparkle(800, 180, 0.9)}`],
};

mkdirSync(OUT, { recursive: true });
await Promise.all(Object.entries(PICTURES).map(([name, [w, h, draw]]) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${printPattern("cloth", 1, PINK, 0.95, [GOLD, WHITE, PLUM])}${printPattern("wrap", 0, "#1F9E8F", 0.7)}</defs>${draw(w, h)}</svg>`))
    .flatten({ background: "#fff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`)));
