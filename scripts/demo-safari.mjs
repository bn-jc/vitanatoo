/**
 * Draws the "Safari" demo's pictures: public/demo-art/safari/{name}.jpg: a boy
 * of our own and the page's own animals (trail/animals.ts).
 *   node scripts/demo-safari.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { ACACIA, ANIMALS, EMBONDEIRO } from "../src/components/invite/trail/animals.ts";

const OUT = process.env.OUT ?? "public/demo-art/safari";
const [giraffe, elephant, lion, zebra] = ANIMALS;
const face = (body, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const tree = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}">${ACACIA}</g>`;
const baobab = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}">${EMBONDEIRO}</g>`;
const grass = (w, y, h, fill, tall = 60) => `<path d="M0 ${y}${Array.from({ length: Math.ceil(w / 22) + 1 }, (_, i) => `L${i * 22 + 6} ${y - tall * (0.5 + ((i * 37) % 50) / 100)}L${i * 22 + 22} ${y}`).join("")}V${h}H0Z" fill="${fill}"/>`;

/** Milton with his hat and binoculars. 0,0 is between the eyes; the face is about 400 wide. */
const milton = `
  <path d="M-330 640Q-320 330-120 300H120Q320 330 330 640Z" fill="#C9A66B"/><path d="M-120 300L0 420L120 300L70 260H-70Z" fill="#E4C78F"/><path d="M0 420V640" stroke="#A9854B" stroke-width="8"/>
  <rect x="-236" y="450" width="140" height="120" rx="10" fill="#B8935A"/><path d="M-236 486H-96" stroke="#97743F" stroke-width="8"/>
  <path d="M-72 190H72V310Q0 380-72 310Z" fill="#5A3322"/>
  <ellipse cx="-206" cy="30" rx="36" ry="50" fill="#6B3E29"/><ellipse cx="206" cy="30" rx="36" ry="50" fill="#6B3E29"/>
  <path d="M-204-60Q-214 120-130 206Q0 292 130 206Q214 120 204-60Z" fill="#7A4830"/>
  <ellipse cx="-122" cy="112" rx="46" ry="30" fill="#B5573A" opacity="0.45"/><ellipse cx="122" cy="112" rx="46" ry="30" fill="#B5573A" opacity="0.45"/>
  <ellipse cx="-80" cy="18" rx="35" ry="42" fill="#fff"/><ellipse cx="80" cy="18" rx="35" ry="42" fill="#fff"/>
  <circle cx="-74" cy="22" r="25" fill="#24140E"/><circle cx="86" cy="22" r="25" fill="#24140E"/><circle cx="-65" cy="12" r="8" fill="#fff"/><circle cx="95" cy="12" r="8" fill="#fff"/>
  <path d="M-122-48Q-82-72-44-52M44-52Q82-72 122-48" fill="none" stroke="#24140E" stroke-width="13" stroke-linecap="round"/>
  <path d="M-24 82Q0 102 24 82" fill="none" stroke="#5A3322" stroke-width="11" stroke-linecap="round"/>
  <path d="M-84 128Q0 148 84 128Q70 214 0 214Q-70 214-84 128Z" fill="#7C2320"/><path d="M-74 131Q0 148 74 131L66 160Q0 172-66 160Z" fill="#fff"/><path d="M-6 145H8V165H-6Z" fill="#7C2320"/>
  <path d="M-300-66Q-250-112 0-112Q250-112 300-66Q240-34 0-46Q-240-34-300-66Z" fill="#B8893F"/>
  <path d="M-196-96Q-196-290-60-286Q0-262 60-286Q196-290 196-96Q0-124-196-96Z" fill="#D7AC5E"/><path d="M-198-128Q0-160 198-128V-92Q0-122-198-92Z" fill="#7A3A17"/>
  <path d="M-96 296Q-110 420-70 440M96 296Q110 420 70 440" fill="none" stroke="#2B1D12" stroke-width="12"/>
  <rect x="-104" y="420" width="92" height="128" rx="26" fill="#2B2B26"/><rect x="12" y="420" width="92" height="128" rx="26" fill="#2B2B26"/><rect x="-24" y="446" width="48" height="50" fill="#45453D"/>
  <ellipse cx="-58" cy="546" rx="46" ry="16" fill="#7FB4C4"/><ellipse cx="58" cy="546" rx="46" ry="16" fill="#7FB4C4"/>`;

const PICTURES = {
  milton: `<rect width="1000" height="1000" fill="#FFC94A"/><circle cx="500" cy="440" r="430" fill="#FFDB7E"/>${baobab(130, 820, 1.9, "#C98A2B")}${tree(880, 820, 1.4, "#C98A2B")}${grass(1000, 860, 1000, "#A9722A", 120)}${face(milton, 500, 440, 0.98)}${grass(1000, 1000, 1000, "#5F7A34", 150)}`,
  leao: `<rect width="900" height="900" fill="#F5C66A"/><circle cx="700" cy="190" r="110" fill="#FFF0B8"/>${baobab(130, 650, 1.75, "#8C6A2C")}<path d="M0 640Q450 580 900 650V900H0Z" fill="#D59A3E"/>${face(lion, 460, 500, 2.5)}${grass(900, 900, 900, "#B0752A", 190)}`,
  elefante: `<rect width="900" height="900" fill="#BFE0DA"/><path d="M0 480Q450 420 900 480V900H0Z" fill="#8DB36B"/>${tree(760, 520, 1.6, "#5E8147")}${face(elephant, 450, 440, 2.5)}<path d="M0 730Q110 700 225 730T450 730T675 730T900 730V900H0Z" fill="#4E9DB3"/><path d="M80 800Q160 776 240 800M360 830Q450 804 540 830M660 790Q740 766 820 790" fill="none" stroke="#D5F0F2" stroke-width="12" stroke-linecap="round"/>${[[300, 640, 20], [250, 590, 14], [620, 640, 20], [670, 580, 14], [560, 690, 12], [350, 700, 12]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.8}Q${x + r * 1.3} ${y} ${x} ${y + r}Q${x - r * 1.3} ${y} ${x} ${y - r * 1.8}Z" fill="#E6F8FA"/>`).join("")}`,
  girafa: `<rect width="900" height="900" fill="#9ED3E6"/><path d="M90 200Q120 140 190 160Q250 110 300 170Q360 170 350 220H90Z" fill="#fff" opacity="0.9"/><path d="M378 560H542L580 900H340Z" fill="#F2B64C"/><path d="M400 640L450 620L470 690L410 700ZM500 700L550 690L556 770L506 780ZM400 760L450 750L460 830L396 840Z" fill="#8A4B1D"/>${face(giraffe, 460, 450, 2.6)}<path d="M0 900V690Q60 640 130 690Q170 620 260 680Q320 700 330 780Q340 860 320 900ZM900 900V720Q820 640 750 710Q660 690 640 790Q620 860 640 900Z" fill="#4E7A3A"/>`,
  zebra: `<rect width="900" height="900" fill="#F3A35C"/><circle cx="200" cy="230" r="120" fill="#FFE2A0"/>${tree(770, 660, 1.9, "#A6552A")}<path d="M0 660Q450 600 900 670V900H0Z" fill="#C06E30"/><path d="M330 620H590L640 900H270Z" fill="#fff"/><path d="M322 680L460 730L600 680V710L460 770L316 710ZM304 790L460 840L618 790V824L460 880L298 824Z" fill="#2B1D12"/>${face(zebra, 460, 460, 2.5)}`,
};
mkdirSync(OUT, { recursive: true });
for (const [name, svg] of Object.entries(PICTURES)) {
  const size = name === "milton" ? 1000 : 900;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${svg}</svg>`)).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
}
