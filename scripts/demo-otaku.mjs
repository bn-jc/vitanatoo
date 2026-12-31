/**
 * Draws the "Otaku" demo's pictures: public/demo-art/otaku/{name}.jpg.
 * A character of our own, inked like a manga page: never one from a series.
 *   npx tsx scripts/demo-otaku.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { printPattern } from "../src/components/invite/cloth/prints.ts";

const OUT = process.env.OUT ?? "public/demo-art/otaku";
const INK = "#111111", SUN = "#FFD400", PAPER = "#FFFFFF", SKIN = "#8A5638", SHADE = "#643A25", TONE = "#C9C9C9";

/** A steady "random" sequence, so a drawing comes out the same every time. */
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const at = (x, y, body, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`;
const flip = (body) => `<g transform="scale(-1 1)">${body}</g>`;

/** Speed lines: wedges from the edge of the picture towards a clear middle. */
const speed = (w, h, cx, cy, rx, ry, colour = INK, n = 110, seed = 5) => {
  const d = dice(seed), far = Math.hypot(w, h);
  return many(n, (i) => {
    const a = ((i + d() * 0.8) / n) * Math.PI * 2, half = 0.004 + d() * 0.013, k = 1 + d() * 0.45;
    const p = (ang, x, y) => `${(cx + Math.cos(ang) * x).toFixed(1)} ${(cy + Math.sin(ang) * y).toFixed(1)}`;
    return `<path d="M${p(a, rx * k, ry * k)}L${p(a - half, far, far)}L${p(a + half, far, far)}Z" fill="${colour}"/>`;
  });
};
const burst = (r1, r2, n, seed = 3) => { const d = dice(seed); return `M${Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? r2 * (0.92 + d() * 0.16) : r1 * (0.82 + d() * 0.34); return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L")}Z`; };

// ── Him: his face is around 0,0 and about 340 wide ─────────────────────────
const eye = `
  <path d="M-54 2Q-8-54 56-20Q58 30 24 50Q-22 56-42 30Z" fill="${PAPER}"/>
  <clipPath id="iris"><path d="M-54 2Q-8-54 56-20Q58 30 24 50Q-22 56-42 30Z"/></clipPath>
  <g clip-path="url(#iris)"><ellipse cx="6" cy="6" rx="33" ry="45" fill="#2A150C"/><path d="M-22 18Q6 66 34 18Q6 34-22 18Z" fill="#E08A1E"/><ellipse cx="6" cy="2" rx="15" ry="22" fill="${INK}"/><path d="M-60-40H70V-18Q0-44-60 4Z" fill="${INK}" opacity=".35"/></g>
  <circle cx="-7" cy="-13" r="12" fill="${PAPER}"/><circle cx="20" cy="24" r="6" fill="${PAPER}"/>
  <path d="M-62 8Q-14-64 62-26L74-40Q72-12 58-8Q-8-44-62 8Z" fill="${INK}"/>
  <path d="M-30 52Q0 62 28 52" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
const eyes = `${at(82, 14, eye)}${at(-82, 14, flip(eye))}
  <path d="M26-58L132-96L140-74L34-34Z" fill="${INK}"/><path d="M-26-58L-132-96L-140-74L-34-34Z" fill="${INK}"/>`;
const HAIR = "M-196 20L-206-70L-262-96L-214-134L-284-196L-212-204L-256-292L-168-266L-178-366L-98-302L-74-412L-8-318L52-420L84-306L172-372L164-268L254-296L212-208L288-200L216-136L264-98L206-70L196 20L170-30L150-104L96-60L60-126L2-66L-44-130L-92-62L-146-108L-168-30Z";
const head = `
  <path d="M-84 150V330H84V150Z" fill="${SKIN}" stroke="${INK}" stroke-width="9"/><path d="M-80 176Q0 290 80 176V262Q0 330-80 250Z" fill="${SHADE}"/>
  ${[1, -1].map((k) => `<path d="M${168 * k}-10Q${218 * k}-34 ${208 * k} 26Q${198 * k} 74 ${156 * k} 62Z" fill="${SKIN}" stroke="${INK}" stroke-width="9"/>`).join("")}
  <path d="M-172-120V20C-168 110-96 184-34 218Q0 234 34 218C96 184 168 110 172 20V-120Z" fill="${SKIN}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
  <path d="M-166-120V-12L-140-70L-92-26L-44-94L2-30L60-90L98-24L146-68L166-12V-120Z" fill="${SHADE}"/>
  <path d="M172 20C168 110 96 184 34 218Q12 228 0 226Q104 156 136 34Z" fill="${SHADE}"/>
  ${eyes}
  <path d="M6 66L-8 92L10 94" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-66 122Q10 142 82 104Q74 182 8 184Q-50 182-66 122Z" fill="${INK}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
  <path d="M-54 130Q10 148 72 116Q70 134 64 144Q8 160-46 150Z" fill="${PAPER}"/><path d="M-22 176Q8 156 42 174Q24 184 4 182Z" fill="#D9543F"/>
  <path d="M-128 82l-14 26M-108 88l-14 26M112 82l14 26" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="${HAIR}" fill="${INK}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
  <g fill="none" stroke="#5B5B5B" stroke-width="9" stroke-linecap="round"><path d="M-150-196Q-96-250-34-246M-172-160L-196-150M36-250Q100-250 150-196"/></g>
  <g fill="none" stroke="${PAPER}" stroke-width="7" stroke-linecap="round"><path d="M-128-176Q-84-216-40-214M54-214Q92-212 122-184"/></g>`;
const body = `
  <path d="M-470 760Q-452 420-250 340L-96 268Q0 372 96 268L250 340Q452 420 470 760Z" fill="${SUN}" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/>
  <path d="M470 760Q452 420 250 340L176 306Q330 470 318 760Z" fill="#E0A800"/><path d="M470 760Q452 420 250 340" fill="none" stroke="${INK}" stroke-width="11"/>
  <path d="M-318 760Q-326 610-286 520M318 760Q326 610 286 520" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
  <path d="M-196 306Q-150 236-88 246Q0 356 88 246Q150 236 196 306Q120 430 0 440Q-120 430-196 306Z" fill="url(#cloth)" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
  <path d="M-108 268Q0 400 108 268Q60 396 0 400Q-60 396-108 268Z" fill="${INK}"/>
  <path d="M-46 424V566M46 424V540" stroke="${PAPER}" stroke-width="13" stroke-linecap="round"/><path d="M-46 424V566M46 424V540" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M-176 330Q-196 470 0 482Q196 470 176 330" fill="none" stroke="${INK}" stroke-width="30"/><path d="M-176 330Q-196 470 0 482Q196 470 176 330" fill="none" stroke="${PAPER}" stroke-width="14"/>
  ${[1, -1].map((k) => at(176 * k, 336, `<rect x="-36" y="-62" width="72" height="124" rx="30" fill="${PAPER}" stroke="${INK}" stroke-width="10"/><rect x="${k > 0 ? 6 : -28}" y="-44" width="22" height="88" rx="11" fill="${INK}"/>`, 1, 14 * k)).join("")}`;
const hero = at(0, -46, body) + head;

/** Leaping, all in ink. */
const leap = `<g fill="${INK}" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
  <path d="${HAIR}" transform="translate(40 -250) scale(.36) rotate(12)" stroke="none"/><ellipse cx="42" cy="-240" rx="56" ry="66"/>
  <path d="M-14-168L78-160L96 30L-30 40Z" stroke-width="26"/>
  <g fill="none" stroke-width="50"><path d="M70-142L168-226L226-352"/><path d="M-8-140L-112-84L-196-140"/><path d="M66 30L176 70L150 200"/><path d="M0 36L-108 124L-250 132"/></g>
  <circle cx="230" cy="-372" r="38"/><circle cx="-208" cy="-150" r="34"/><path d="M118 192H214L208 232H116ZM-252 104L-300 100L-306 190L-262 176Z" stroke-width="16"/></g>`;

/** The chapa, coming straight at us, its cobrador at the door. */
const chapa = `
  <g stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">
  <path d="M262 40L372 6L360-92" fill="none" stroke-width="58"/><path d="M262 40L372 6L360-92" fill="none" stroke="${SKIN}" stroke-width="38"/><path d="M262 40L322 22" fill="none" stroke="${SUN}" stroke-width="42"/><circle cx="358" cy="-112" r="32" fill="${SKIN}" stroke-width="10"/>
  <path d="M-236 250H-140V352Q-140 372-160 372H-216Q-236 372-236 352ZM140 250H236V352Q236 372 216 372H160Q140 372 140 352Z" fill="${INK}" stroke-width="12"/>
  <path d="M-228-330Q-222-372-180-372H180Q222-372 228-330L268-40V260Q268 290 238 290H-238Q-268 290-268 260V-40Z" fill="${PAPER}" stroke-width="16"/>
  <path d="M-150-440H150V-372H-150Z" fill="${INK}" stroke-width="12"/>
  <path d="M-196-316H196L232-62H-232Z" fill="#2B2B2B" stroke-width="13"/>
  <path d="M-270 30H270V92H-270Z" fill="${SUN}" stroke-width="12"/>
  <path d="M-268-120L-330-134V-46L-268-52ZM268-120L330-134V-46L268-52Z" fill="${INK}" stroke-width="8"/>
  <circle cx="-190" cy="160" r="42" fill="${PAPER}" stroke-width="13"/><circle cx="190" cy="160" r="42" fill="${PAPER}" stroke-width="13"/>
  <path d="M-116 130H116V190H-116Z" fill="${INK}" stroke-width="10"/><path d="M-282 218H282V268H-282Z" fill="${TONE}" stroke-width="13"/></g>
  <path d="M-100 150H100M-100 170H100" stroke="${TONE}" stroke-width="7"/>
  <text y="-388" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-weight="800" font-size="50" letter-spacing="4" fill="${SUN}">BAIXA</text>
  <g transform="translate(-188 0)"><g fill="${SKIN}"><circle cx="98" cy="-168" r="42"/><path d="M34-68Q40-124 98-124Q156-124 162-68Z" fill="${PAPER}"/></g><path d="M54-178Q58-226 98-226Q138-226 142-178Z" fill="${SUN}"/><path d="M36-186H100V-170H36Z" fill="${SUN}"/>
  <path d="M34-76Q60-130 98-130Q136-130 162-76" fill="none" stroke="${INK}" stroke-width="15"/></g>
  <path d="M96-296H170L116-82H60Z" fill="${PAPER}" opacity=".28"/><path d="M30-296H60L6-82H-24Z" fill="${PAPER}" opacity=".28"/>`;

const bolo = `
  <ellipse cy="236" rx="330" ry="40" fill="${INK}"/>
  <path d="M-260 20V220Q0 290 260 220V20Z" fill="${PAPER}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="M130 48V258Q214 246 260 220V20Z" fill="${TONE}"/>
  <path d="M-260 20V96Q-226 140-196 100Q-166 60-136 112Q-104 168-70 118Q-40 78-4 124Q34 170 66 118Q96 72 130 116Q164 156 196 104Q228 62 260 98V20Z" fill="${SUN}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
  <ellipse cy="20" rx="260" ry="58" fill="${SUN}" stroke="${INK}" stroke-width="13"/>
  ${[-140, -48, 48, 140].map((x, i) => `<rect x="${x - 15}" y="${-110 + (i % 3 ? 14 : 0)}" width="30" height="130" fill="${i % 2 ? TONE : PAPER}" stroke="${INK}" stroke-width="9"/><path d="M${x}${-206 + (i % 3 ? 14 : 0)}q40 56 0 88q-40-32 0-88Z" fill="${SUN}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`).join("")}`;

/** The last badjia on the plate, and four hands that saw it. */
const hand = (x, y, r, sleeve) => at(x, y, `<path d="M-560-62H-190V62H-560Z" fill="${sleeve}" stroke="${INK}" stroke-width="12"/><path d="M-196-74H-160V74H-196Z" fill="${PAPER}" stroke="${INK}" stroke-width="11"/>
  <path d="M-164-52Q-110-62-70-66L44-58Q66-54 62-38Q58-24 38-24L-14-22L78-14Q98-10 96 6Q92 20 74 18L-12 14L58 30Q76 36 72 50Q66 62 48 58L-24 42L22 62Q38 70 32 82Q24 92 8 86L-74 64Q-120 66-164 52Z" fill="${SKIN}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/><path d="M-60-62L-26-100Q-10-112 2-100Q12-88 0-74L-22-50" fill="${SKIN}" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/><path d="M-150 34Q-100 46-60 44" stroke="${SHADE}" stroke-width="10" fill="none" stroke-linecap="round"/>`, 1, r);
const badjia = `<ellipse cy="96" rx="262" ry="82" fill="${INK}"/><ellipse cy="78" rx="256" ry="76" fill="${PAPER}" stroke="${INK}" stroke-width="12"/><ellipse cy="74" rx="176" ry="46" fill="url(#cloth)" stroke="${INK}" stroke-width="8"/>
  <path d="M-92 40Q-112-8-74-36Q-60-76-12-70Q30-92 58-58Q104-44 92 2Q104 44 54 62Q10 84-34 66Q-78 70-92 40Z" fill="${SUN}" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="M92 2Q104 44 54 62Q10 84-34 66Q40 56 60 8Q70-20 58-58Q104-44 92 2Z" fill="#E0A800"/>
  <g fill="${INK}"><circle cx="-46" cy="-6" r="7"/><circle cx="-12" cy="-36" r="6"/><circle cx="-20" cy="30" r="8"/><circle cx="26" cy="-10" r="6"/><circle cx="40" cy="32" r="7"/></g>
  ${hand(-190, -110, 26, SUN)}${hand(-214, 150, -20, INK)}<g transform="scale(-1 1)">${hand(-200, -96, 24, PAPER)}${hand(-206, 164, -22, TONE)}</g>`;

const PICTURES = {
  heroi: [1000, 1250, (w, h) => `<rect width="${w}" height="${h}" fill="${PAPER}"/>${speed(w, h, 500, 560, 420, 500)}${at(500, 610, hero, 1.14, -4)}`],
  badjia: [1200, 750, (w, h) => `<rect width="${w}" height="${h}" fill="${PAPER}"/>${speed(w, h, 600, 400, 330, 190, INK, 120, 9)}${at(600, 420, badjia)}`],
  salto: [900, 1100, (w, h) => `<rect width="${w}" height="${h}" fill="${SUN}"/>${speed(w, h, 450, 560, 330, 400, INK, 70, 11)}${at(450, 560, `<path d="${burst(400, 330, 22)}" fill="${PAPER}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`)}${at(450, 620, leap, 1.02)}`],
  chapa: [900, 1100, (w, h) => `<rect width="${w}" height="${h}" fill="${SUN}"/>${speed(w, h, 450, 520, 390, 420, INK, 80, 23)}<path d="M-20 912L920 868V1120H-20Z" fill="${INK}"/><path d="M400 1100L432 960H468L500 1100Z" fill="${PAPER}"/>${at(436, 590, chapa, 1.08, -5)}`],
  bolo: [1200, 750, (w, h) => `<rect width="${w}" height="${h}" fill="${INK}"/>${speed(w, h, 600, 400, 400, 300, PAPER, 90, 17)}${at(600, 420, bolo, 1.06)}`],
};

mkdirSync(OUT, { recursive: true });
await Promise.all(Object.entries(PICTURES).map(([name, [w, h, draw]]) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${printPattern("cloth", 2, SUN, 0.9, [INK, PAPER, INK])}</defs>${draw(w, h)}</svg>`))
    .flatten({ background: "#fff" }).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`)));
