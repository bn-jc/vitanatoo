/**
 * Draws the "Disco de Ouro" demo's pictures: public/demo-art/disco/{name}.jpg.
 * A woman of our own and her music: never an artist, a record or a label.
 *   npx tsx scripts/demo-disco.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { printPattern } from "../src/components/invite/cloth/prints.ts";

const OUT = process.env.OUT ?? "public/demo-art/disco";
const [GREEN, GOLD, INK, CREAM, CORAL] = ["#0E5447", "#E2B13C", "#14110C", "#F8F2E2", "#E4673F"];
const rays = (x, y, n, a, b, r = 1400) => Array.from({ length: n }, (_, i) => { const t = (k) => (k * Math.PI) / n; return `<path d="M${x} ${y}L${x + r * Math.cos(t(2 * i))} ${y + r * Math.sin(t(2 * i))}L${x + r * Math.cos(t(2 * i + 1))} ${y + r * Math.sin(t(2 * i + 1))}Z" fill="${i % 2 ? a : b}"/>`; }).join("");
/** The mirror ball, its tiles lit here and there. */
const ball = (x, y, r) => `<path d="M${x} 0V${y - r}" stroke="#E9ECEC" stroke-width="7"/><clipPath id="b"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#b)"><rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" fill="#6F8790"/>${Array.from({ length: 12 }, (_, j) => Array.from({ length: 12 }, (_, i) => { const u = (i - 5.5) / 6, v = (j - 5.5) / 6; const s = (2 * r) / 12; return `<rect x="${(x + u * r - s / 2 + 2).toFixed(1)}" y="${(y + v * r - s / 2 + 2).toFixed(1)}" width="${(s - 4).toFixed(1)}" height="${(s - 4).toFixed(1)}" fill="${["#F7FBFA", "#A9C4C9", "#7F9BA4", "#CFE0E2", GOLD, "#8FB0B6"][(i * 5 + j * 7 + ((i * j) % 4)) % 6]}" opacity="${(1 - (u * u + v * v) * 0.45).toFixed(2)}"/>`; }).join("")).join("")}</g>`;
/** Somebody dancing, seen from behind the lights. */
const dancer = (x, s, fill, flip = 1) => `<g transform="translate(${x} 900) scale(${s * flip} ${s})" fill="${fill}"><circle cx="0" cy="-440" r="54"/><circle cx="0" cy="-470" r="66"/><path d="M-56-370Q0-396 56-370L46-210Q90-120 84-40H-84Q-90-120-46-210Z"/><path d="M46-352L128-430L104-560" fill="none" stroke="${fill}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="M-46-352L-132-300L-96-214" fill="none" stroke="${fill}" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><path d="M-38-60V0M44-60L70 0" stroke="${fill}" stroke-width="38" stroke-linecap="round"/></g>`;

/** Sandra: afro, big gold hoops, laughing. 0,0 is between the eyes. */
const sandra = `
  <path d="M-380 660Q-350 380-110 330H110Q350 380 380 660Z" fill="url(#cloth)"/><path d="M-120 326Q0 520 120 326Z" fill="#5A3021"/>
  <circle cx="0" cy="-70" r="335" fill="#1C120E"/>${[[-300, 40, 120], [300, 40, 120], [-230, -260, 130], [230, -260, 130], [0, -340, 130], [-330, -110, 110], [330, -110, 110]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1C120E"/>`).join("")}
  <path d="M-66 180H66V340Q0 400-66 340Z" fill="#6E3C2A"/>
  <path d="M-172-80Q-184 110-104 206Q0 292 104 206Q184 110 172-80Q100-150 0-150Q-100-150-172-80Z" fill="#8A4F37"/>
  <circle cx="-186" cy="196" r="66" fill="none" stroke="${GOLD}" stroke-width="16"/><circle cx="186" cy="196" r="66" fill="none" stroke="${GOLD}" stroke-width="16"/><circle cx="-182" cy="118" r="13" fill="${GOLD}"/><circle cx="182" cy="118" r="13" fill="${GOLD}"/>
  <path d="M-122-8Q-78 30-32-4M32-4Q78 30 122-8" fill="none" stroke="#1C120E" stroke-width="15" stroke-linecap="round"/>
  <path d="M-122-8L-146-24M122-8L146-24M-110 8L-128 0M110 8L128 0" stroke="#1C120E" stroke-width="9" stroke-linecap="round"/>
  <path d="M-126-32Q-78-72-30-38Q-78-46-126-32ZM126-32Q78-72 30-38Q78-46 126-32Z" fill="${GOLD}" opacity="0.7"/>
  <path d="M-130-74Q-82-104-36-84M36-84Q82-104 130-74" fill="none" stroke="#1C120E" stroke-width="13" stroke-linecap="round"/>
  <path d="M-22 74Q0 92 22 74" fill="none" stroke="#5F3121" stroke-width="10" stroke-linecap="round"/>
  <path d="M-92 120Q0 104 92 120Q74 222 0 222Q-74 222-92 120Z" fill="#8E1F24"/><path d="M-80 124Q0 110 80 124L72 154Q0 166-72 154Z" fill="#fff"/>
  <path d="M-96 118Q0 96 96 118" fill="none" stroke="#C8333A" stroke-width="12" stroke-linecap="round"/>
  <path d="M-88 350Q0 440 88 350" fill="none" stroke="${GOLD}" stroke-width="14"/>`;

const PICTURES = {
  sandra: `<rect width="1000" height="1000" fill="${GOLD}"/>${rays(500, 420, 16, "#EDC663", "#F3D584")}<g transform="translate(500 430) scale(0.86)">${sandra}</g>`,
  pista: `<rect width="900" height="900" fill="#123C46"/><path d="M450 240L-60 900H200ZM450 240L330 900H570ZM450 240L700 900H960Z" fill="${GOLD}" opacity="0.32"/>${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 211) % 900}" cy="${(i * 137) % 620}" r="${5 + (i % 4) * 3}" fill="${CREAM}" opacity="0.6"/>`).join("")}${ball(450, 240, 160)}${dancer(170, 0.86, CORAL)}${dancer(450, 0.94, GOLD, -1)}${dancer(735, 0.86, "#6FB6A4")}`,
  timbila: `<rect width="900" height="900" fill="${CORAL}"/>${rays(450, 300, 12, "#E97A55", "#E4673F")}<path d="M0 730H900V900H0Z" fill="#8A3A20"/>${Array.from({ length: 9 }, (_, i) => { const x = 130 + i * 80, r = 58 - i * 3.4; return `<path d="M${x - 13} 470H${x + 13}L${x + 20} 540H${x - 20}Z" fill="#A8743A"/><circle cx="${x}" cy="${560 + r * 0.6}" r="${r}" fill="${i % 2 ? "#C98A45" : "#D89B52"}"/><circle cx="${x}" cy="${560 + r * 0.8}" r="${r * 0.3}" fill="#6B3E1C"/>`; }).join("")}<path d="M70 470H830V506H70Z" fill="#5B3014"/>${Array.from({ length: 9 }, (_, i) => { const x = 130 + i * 80, h = 270 - i * 15; return `<rect x="${x - 35}" y="${470 - h * 0.72}" width="70" height="${h}" rx="9" fill="${i % 2 ? "#B5713A" : "#C98446"}"/><path d="M${x - 14} ${486 - h * 0.72}V${452 + h * 0.2}" stroke="#8E5326" stroke-width="5" opacity=".5"/><circle cx="${x}" cy="${500 - h * 0.72}" r="6" fill="#4A2510"/><circle cx="${x}" cy="${446 + h * 0.26}" r="6" fill="#4A2510"/>`; }).join("")}${[[300, 330, -34], [600, 350, 30]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0V-260" stroke="${INK}" stroke-width="15" stroke-linecap="round"/><rect x="-32" y="-22" width="64" height="44" rx="21" fill="${GOLD}"/></g>`).join("")}`,
  cassete: `<rect width="900" height="900" fill="${GREEN}"/><path d="M0 610H900V660H0Z" fill="${GOLD}"/><path d="M0 680H900V730H0Z" fill="${CORAL}"/><path d="M0 750H900V800H0Z" fill="${CREAM}"/><g transform="rotate(-8 450 430)"><rect x="110" y="210" width="680" height="430" rx="34" fill="${INK}"/><rect x="160" y="256" width="580" height="250" rx="16" fill="${CREAM}"/><path d="M160 420H740V470H160Z" fill="${CORAL}"/><rect x="250" y="340" width="400" height="120" rx="60" fill="${INK}"/>${[322, 578].map((x) => `<circle cx="${x}" cy="400" r="44" fill="${CREAM}"/>${[0, 60, 120].map((a) => `<path d="M${x - 40} 400H${x + 40}" stroke="${INK}" stroke-width="10" transform="rotate(${a} ${x} 400)"/>`).join("")}<circle cx="${x}" cy="400" r="19" fill="${CREAM}"/>`).join("")}<path d="M200 296H700" stroke="${INK}" stroke-width="6" opacity="0.4"/><path d="M250 640L280 540H620L650 640Z" fill="#3A352B"/><circle cx="330" cy="604" r="14" fill="${INK}"/><circle cx="570" cy="604" r="14" fill="${INK}"/></g>`,
  radio: `<rect width="900" height="900" fill="#F0C768"/><path d="M0 650H900V900H0Z" fill="#8A4B25"/><path d="M0 650H900V672H0Z" fill="#6E3819"/><path d="M640 250L760 70" stroke="#C9D2D3" stroke-width="12" stroke-linecap="round"/><circle cx="762" cy="66" r="14" fill="#C9D2D3"/><rect x="120" y="250" width="660" height="420" rx="46" fill="${GREEN}"/><rect x="152" y="282" width="596" height="356" rx="26" fill="${CREAM}"/><circle cx="330" cy="460" r="140" fill="${INK}"/>${[116, 86, 56, 26].map((r) => `<circle cx="330" cy="460" r="${r}" fill="none" stroke="${GOLD}" stroke-width="7"/>`).join("")}<rect x="510" y="322" width="204" height="110" rx="12" fill="${GREEN}"/><path d="M530 390H694M550 390V362M585 390V372M620 390V362M655 390V372" stroke="${CREAM}" stroke-width="6"/><path d="M604 340V414" stroke="${CORAL}" stroke-width="8"/><circle cx="562" cy="530" r="50" fill="${GOLD}"/><path d="M562 530L590 494" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="676" cy="530" r="38" fill="${GOLD}"/><path d="M676 530L656 506" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
};
mkdirSync(OUT, { recursive: true });
for (const [name, svg] of Object.entries(PICTURES)) {
  const size = name === "sandra" ? 1000 : 900;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs>${printPattern("cloth", 2, GREEN, 1.15, [GOLD, CREAM, CORAL])}</defs>${svg}</svg>`)).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
}
