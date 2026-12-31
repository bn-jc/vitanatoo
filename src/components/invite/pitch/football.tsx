import React from "react";
import type { InviteColors } from "@/lib/invitations";
import { contrastRatio } from "@/lib/contrast";

/**
 * What the pitch layout ("Futebol") is drawn with: the mown grass, the ball, the
 * shirt and a player's sticker. No club's shirt, crest or player, ever.
 */

const GRASS = "#0A7A3F";
const MOWN = "#0B6E3A";
export const WHITE = "#FFFFFF";

const INK = "#14161F";

/** The team's colour, exactly as the family picked it. */
export const shirtColour = (c: InviteColors) => c.team || c.primary;
/** What reads on it: white, or ink on a yellow or white shirt. */
export const onShirt = (colour: string) => (contrastRatio(WHITE, colour) >= 4.5 ? WHITE : INK);

/** The invitation's colours for something written on the grass: chalk white, the same in both themes. */
export const onGrass = (c: InviteColors): InviteColors => ({ ...c, bg: GRASS, card: GRASS, primary: WHITE, secondary: WHITE, text: WHITE, muted: "#E6F2EA", onPrimary: INK, onFill: INK });

/** The name as shirts carry it: one word, or the first of a double name, when all of it would be too small to read. */
export function shirtName(name: string): string {
  if (name.length <= 13) return name;
  const word = name.trim().split(/\s+/)[0];
  return word.length <= 13 ? word : word.split("-")[0];
}

/** Grass in mown bands: white reads on both greens (over 5:1). */
export const grass = (band = 64): React.CSSProperties => ({
  backgroundColor: GRASS,
  backgroundImage: `repeating-linear-gradient(180deg, ${GRASS} 0 ${band}px, ${MOWN} ${band}px ${band * 2}px)`,
});

const penta = (r: number, turn = -90) => Array.from({ length: 5 }, (_, i) => {
  const a = ((turn + i * 72) * Math.PI) / 180;
  return [Math.round(Math.cos(a) * r * 10) / 10, Math.round(Math.sin(a) * r * 10) / 10];
});
const INNER = penta(34);
const MID = penta(68);
const SEAMS = INNER.map(([x, y], i) => `M${x} ${y}L${MID[i].join(" ")}`).join("")
  + MID.map(([x, y], i) => { const [nx, ny] = MID[(i + 1) % 5]; return `M${x} ${y}L${((x + nx) * 0.72).toFixed(1)} ${((y + ny) * 0.72).toFixed(1)}L${nx} ${ny}`; }).join("");
const PATCHES = [INNER, ...penta(102).map(([x, y], i) => penta(36, 90 + i * 72).map(([a, b]) => [a + x, b + y]))]
  .map((points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`).join("");

export function Ball({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg data-testid="ball" aria-hidden="true" viewBox="-104 -104 208 208" className={className} style={{ display: "block", ...style }}>
      <clipPath id={id}><circle r="100" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <circle r="100" fill={WHITE} />
        <path d="M100 0A100 100 0 0 1-60 80Q60 70 72-70Q100-40 100 0Z" fill="#D8DCE6" />
        <path d={PATCHES} fill="#14161F" />
        <path d={SEAMS} fill="none" stroke="#14161F" strokeWidth="5" />
      </g>
      <circle r="100" fill="none" stroke="#14161F" strokeWidth="5" />
    </svg>
  );
}

/** The back of the shirt: the name over the number, which is the age. Without an age, a ball. */
export function Shirt({ name, number, colour, font, style }: { name: string; number: number | null; colour: string; font: string; style?: React.CSSProperties }) {
  const back = shirtName(name);
  const letters = Math.max(4, back.length);
  const on = onShirt(colour);
  // A green team on the grass: a chalk line keeps the shirt from disappearing.
  const lost = contrastRatio(colour, GRASS) < 1.4;
  return (
    <div data-testid="shirt" aria-hidden="true" style={{ position: "relative", ...style }}>
      <svg viewBox="0 0 400 420" style={{ display: "block", width: "100%", overflow: "visible" }}>
        <path d="M128 22L36 58Q14 70 8 96L0 168L70 188L84 150V396Q84 408 98 408H302Q316 408 316 396V150L330 188L400 168L392 96Q386 70 364 58L272 22Q200 66 128 22Z" fill={colour} stroke={lost ? WHITE : undefined} strokeWidth="5" />
        <path d="M84 150L70 188M316 150L330 188" stroke="#000" strokeOpacity="0.28" strokeWidth="5" />
        <path d="M302 408Q316 408 316 396V150Q300 90 296 40L272 22Q258 220 268 408Z" fill="#000" opacity="0.13" />
        <path d="M128 22Q200 66 272 22" fill="none" stroke={on} strokeWidth="13" />
        <path d="M2 150L74 171M398 150L326 171" stroke={on} strokeWidth="13" />
        <text x="200" y="136" textAnchor="middle" fill={on} style={{ fontFamily: `'${font}', sans-serif`, fontWeight: 800, fontSize: Math.min(62, 420 / letters), letterSpacing: "0.03em" }}>{back.toUpperCase()}</text>
        {number !== null && <text x="200" y="350" textAnchor="middle" fill={on} style={{ fontFamily: `'${font}', sans-serif`, fontWeight: 900, fontSize: number > 99 ? 160 : 256, letterSpacing: "-0.01em", fontVariantNumeric: "lining-nums" }}>{number}</text>}
      </svg>
      {number === null && <Ball style={{ position: "absolute", left: "31%", top: "43%", width: "38%" }} />}
    </div>
  );
}

/** A sticker for the album: the photo in a thick white border, the name on a band below. */
export function Sticker({ children, label, number, colour, body, heading, star = false, style }: { children: React.ReactNode; label?: string; /** The album's star: the name across the strip, as large as it fits. */ star?: boolean; number?: string; colour: string; body: string; heading: string; style?: React.CSSProperties }) {
  return (
    <div style={{ boxSizing: "border-box", width: "100%", padding: 7, background: WHITE, borderRadius: 10, border: "1px solid rgba(20, 22, 31, 0.16)", ...style }}>
      <div style={{ position: "relative", overflow: "hidden", borderRadius: 5, background: colour }}>
        {children}
        {(label || number) && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", minHeight: 44, boxSizing: "border-box", padding: "0.4rem 0.6rem", background: colour, color: onShirt(colour), textAlign: "left" }}>
            {number && <span aria-hidden="true" style={{ fontFamily: `'${heading}', sans-serif`, fontWeight: 900, fontSize: "1.7rem", lineHeight: 1 }}>{number}</span>}
            {label && <span style={{ fontFamily: `'${star ? heading : body}', sans-serif`, ...(star ? { flex: 1, textAlign: "center", textTransform: "uppercase", fontWeight: 900, fontSize: label.length > 14 ? "1.7rem" : "2.6rem", lineHeight: 1 } : { fontWeight: 600, fontSize: "0.95rem", lineHeight: 1.25 }), overflowWrap: "anywhere", minWidth: 0 }}>{label}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

/** The answer's goal, at the top of its card: the ball waits on the spot, and is in the net once the guest confirms. */
export function GoalAndBall({ scored }: { scored: boolean }) {
  return (
    <div aria-hidden="true" data-testid="goal" style={{ position: "absolute", top: 0, left: 0, right: 0, height: "10.5rem", overflow: "hidden", borderRadius: "14px 14px 0 0", pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: "6.4rem", borderTop: `4px solid ${WHITE}` }} />
      <div style={{ position: "absolute", left: "50%", top: "1.4rem", width: "68%", height: "5rem", transform: "translateX(-50%)", boxSizing: "content-box", border: `6px solid ${WHITE}`, borderBottom: "none", borderRadius: "4px 4px 0 0", background: "repeating-linear-gradient(45deg, rgba(255,255,255,0.5) 0 1.5px, transparent 1.5px 13px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.5) 0 1.5px, transparent 1.5px 13px), rgba(0,0,0,0.16)" }} />
      <Ball className="answer-ball" style={{ position: "absolute", left: "50%", top: "7.2rem", width: 46, marginLeft: -23, transform: scored ? "translate(4.4rem, -5.1rem) rotate(300deg) scale(0.8)" : undefined }} />
    </div>
  );
}
