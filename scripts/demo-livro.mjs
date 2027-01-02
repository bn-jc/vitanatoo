/**
 * Draws the "Livro de Histórias" demo's gallery: public/demo-art/livro/{name}.jpg:
 * Denzel with his book, the hare and the tortoise of the tales told here, and
 * his cake with a 4.
 *   node scripts/demo-livro.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = process.env.OUT ?? "public/demo-art/livro";
const star = (x, y, r, fill = "#FFE9B8") => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${fill}"/>`;
const sky = (stars) => `<rect width="900" height="900" fill="#54459B"/><circle cx="450" cy="430" r="400" fill="#6555AE"/>${stars.map((s) => star(...s)).join("")}`;
const moon = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M30-90A95 95 0 1 0 92 42A78 78 0 0 1 30-90Z" fill="#FFD98A"/>`;
const mango = (x, y) => `<path d="M${x} ${y}V${y + 22}" stroke="#3E5B32" stroke-width="5"/><path d="M${x} ${y + 20}Q${x + 26} ${y + 26} ${x + 20} ${y + 56}Q${x + 6} ${y + 76} ${x - 12} ${y + 62}Q${x - 26} ${y + 34} ${x} ${y + 20}Z" fill="#F2A23A"/>`;

/** 0,0 is between the eyes; the face is about 400 wide. */
const denzel = `
  <path d="M-440 640Q-430 340-110 305H110Q430 340 440 640Z" fill="#FFD98A"/>${[360, 440, 520, 600].map((y) => `<path d="M-440 ${y}H440" stroke="#B0395A" stroke-width="22" clip-path="url(#shirt)"/>`).join("")}
  <path d="M-66 190H66V306Q0 366-66 306Z" fill="#5A3322"/>
  <ellipse cx="-204" cy="34" rx="36" ry="48" fill="#6B3E29"/><ellipse cx="204" cy="34" rx="36" ry="48" fill="#6B3E29"/>
  <path d="M-202-50Q-212 124-128 206Q0 286 128 206Q212 124 202-50Q150-190 0-190Q-150-190-202-50Z" fill="#7A4830"/>
  <path d="M-206-20Q-224-216 0-226Q224-216 206-20Q188-112 110-118Q0-132-110-118Q-188-112-206-20Z" fill="#24140E"/>
  <ellipse cx="-122" cy="112" rx="44" ry="28" fill="#B5573A" opacity="0.45"/><ellipse cx="122" cy="112" rx="44" ry="28" fill="#B5573A" opacity="0.45"/>
  <ellipse cx="-78" cy="18" rx="36" ry="44" fill="#fff"/><ellipse cx="78" cy="18" rx="36" ry="44" fill="#fff"/>
  <circle cx="-76" cy="28" r="26" fill="#24140E"/><circle cx="76" cy="28" r="26" fill="#24140E"/><circle cx="-67" cy="17" r="8" fill="#fff"/><circle cx="85" cy="17" r="8" fill="#fff"/>
  <path d="M-118-52Q-80-76-44-58M44-58Q80-76 118-52" fill="none" stroke="#24140E" stroke-width="12" stroke-linecap="round"/>
  <path d="M-22 84Q0 102 22 84" fill="none" stroke="#5A3322" stroke-width="11" stroke-linecap="round"/>
  <path d="M-72 132Q0 150 72 132Q58 200 0 200Q-58 200-72 132Z" fill="#7C2320"/><path d="M-63 135Q0 150 63 135L56 158Q0 168-56 158Z" fill="#fff"/>
  <path d="M-150-176L-176-330L-84-250L0-366L84-250L176-330L150-176Q0-214-150-176Z" fill="#FFC94A" stroke="#E0A02A" stroke-width="8" stroke-linejoin="round"/>
  <circle cx="0" cy="-252" r="17" fill="#B0395A"/><circle cx="-92" cy="-226" r="12" fill="#54459B"/><circle cx="92" cy="-226" r="12" fill="#54459B"/>`;
const openBook = (x, y, s, cover) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-330-70Q-170-130 0-60Q170-130 330-70V150Q170 90 0 160Q-170 90-330 150Z" fill="${cover}"/><path d="M-306-92Q-160-146 0-76V136Q-160 70-306 122Z" fill="#FFF9EE"/><path d="M306-92Q160-146 0-76V136Q160 70 306 122Z" fill="#F3E8D3"/><path d="M-262-52Q-160-84-50-38M-262-8Q-160-40-50 6M-262 36Q-160 4-50 50M262-52Q160-84 50-38M262-8Q160-40 50 6M262 36Q160 4 50 50" fill="none" stroke="#CBBFA8" stroke-width="9" stroke-linecap="round"/></g>`;
const hand = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="44" ry="36" fill="#7A4830"/>`;

const hare = `
  <path d="M-46-96Q-96-270-52-300Q-6-290-12-104ZM12-104Q14-286 62-292Q100-256 46-94Z" fill="#B98A5E"/><path d="M-40-120Q-68-240-48-268Q-24-250-24-120ZM22-120Q30-244 56-260Q72-226 38-116Z" fill="#EFC3A4"/>
  <path d="M-96 250Q-120 60 0 50Q120 60 96 250Z" fill="#B98A5E"/><ellipse cx="0" cy="170" rx="54" ry="74" fill="#F1DCC0"/>
  <ellipse cx="0" cy="-20" rx="96" ry="88" fill="#C79A6C"/><ellipse cx="0" cy="18" rx="48" ry="36" fill="#F1DCC0"/>
  <circle cx="-38" cy="-32" r="14" fill="#24140E"/><circle cx="38" cy="-32" r="14" fill="#24140E"/><circle cx="-33" cy="-38" r="5" fill="#fff"/><circle cx="43" cy="-38" r="5" fill="#fff"/>
  <path d="M-14 0H14L0 14Z" fill="#6B3E29"/><path d="M0 14V24M-22 26Q0 44 22 26" fill="none" stroke="#6B3E29" stroke-width="6" stroke-linecap="round"/>
  <path d="M-86 116Q0 150 86 116L92 196Q0 232-92 196Z" fill="#B0395A"/>${[-54, 0, 54].map((x) => `<circle cx="${x}" cy="${168 + (x ? -6 : 4)}" r="13" fill="#FFD98A"/>`).join("")}`;
const tortoise = `
  <ellipse cx="-96" cy="72" rx="34" ry="42" fill="#7E9A55"/><ellipse cx="96" cy="72" rx="34" ry="42" fill="#7E9A55"/>
  <path d="M138 30Q150-70 214-78Q274-70 262-10Q244 44 150 62Z" fill="#8FAE62"/><circle cx="218" cy="-36" r="12" fill="#24140E"/><circle cx="222" cy="-41" r="4" fill="#fff"/><path d="M216-4Q238 6 252-10" fill="none" stroke="#4F6434" stroke-width="6" stroke-linecap="round"/>
  <path d="M-166 62Q-160-124 0-130Q160-124 166 62Q0 96-166 62Z" fill="#8A5A2E"/><path d="M-50-84H50L78-14L42 50H-42L-78-14Z" fill="#C98A45"/><path d="M-50-84L-92-96M50-84L92-96M78-14L158-8M-78-14L-158-8M-42 50L-58 78M42 50L58 78" stroke="#C98A45" stroke-width="12"/>`;

const PICTURES = {
  denzel: `<defs><clipPath id="shirt"><path d="M-440 640Q-430 340-110 305H110Q430 340 440 640Z"/></clipPath></defs>${sky([[110, 130, 26], [790, 210, 30], [90, 430, 18], [820, 480, 20], [210, 250, 14]])}${moon(740, 110, 0.7)}<g transform="translate(450 410) scale(0.86)">${denzel}</g>${openBook(450, 740, 0.86, "#B0395A")}${hand(180, 800)}${hand(720, 800)}`,
  contos: `${sky([[120, 300, 22], [770, 330, 26], [470, 90, 20], [640, 180, 14]])}${moon(660, 120, 0.8)}
    <path d="M150 640Q190 400 150 250L210 250Q230 420 240 640Z" fill="#7A4A2A"/><path d="M-60 260Q-60 120 80 110Q130 20 240 60Q380 50 390 170Q440 260 330 300Q200 340 60 310Q-50 330-60 260Z" fill="#4E7A3A"/>${mango(70, 290)}${mango(300, 280)}${mango(180, 306)}
    <path d="M0 620Q450 560 900 630V900H0Z" fill="#8DB36B"/><g transform="translate(400 420) scale(0.92)">${hare}</g><g transform="translate(640 600) scale(0.84)">${tortoise}</g>${openBook(450, 780, 1.16, "#B0395A")}`,
  bolo: `${sky([[130, 180, 26], [780, 160, 28], [90, 480, 18], [820, 470, 20], [260, 90, 14], [650, 80, 16]])}
    <path d="M0 730H900V900H0Z" fill="#B0395A"/><path d="M0 730H900V760H0Z" fill="#8C2A46"/>
    <ellipse cx="450" cy="750" rx="320" ry="34" fill="#FFF9EE"/>
    <path d="M200 560H700V740Q450 770 200 740Z" fill="#EAD9B8"/><path d="M200 560H700V600Q680 640 650 606Q625 664 590 608Q560 650 530 608Q495 670 455 608Q425 650 390 608Q355 664 320 606Q290 646 260 606Q225 640 200 600Z" fill="#FFF9EE"/>
    <path d="M290 410H610V562H290Z" fill="#F3C8D2"/><path d="M290 410H610V446Q590 480 565 450Q540 496 505 450Q475 486 445 450Q410 496 380 450Q350 482 325 450Q305 476 290 446Z" fill="#FFF9EE"/>
    ${[240, 320, 400, 480, 560, 640].map((x, i) => `<circle cx="${x + 10}" cy="700" r="14" fill="${["#54459B", "#F2A23A", "#B0395A"][i % 3]}"/>`).join("")}
    <path d="M478 216L384 346V368H464V408H506V368H532V332H506V216ZM464 332H430L464 282Z" fill="#FFC94A" stroke="#E0A02A" stroke-width="6" stroke-linejoin="round" fill-rule="evenodd"/>
    <path d="M492 216V196" stroke="#24140E" stroke-width="6"/><path d="M492 126Q522 164 492 200Q462 164 492 126Z" fill="#F2803A"/><path d="M492 156Q506 178 492 196Q478 178 492 156Z" fill="#FFE9B8"/>`,
};
mkdirSync(OUT, { recursive: true });
await Promise.all(Object.entries(PICTURES).map(([name, svg]) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">${svg}</svg>`)).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`)));
