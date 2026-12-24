"use client";
import React, { useId, useState } from "react";

/**
 * The "balloons" special effect: real-looking balloons let go when the guest
 * opens the invitation, and again when they confirm. A release of balloons
 * rising once, then a few stragglers for about a minute, then nothing: a
 * moment, not wallpaper (and no motion past the first minute, so there is
 * nothing to pause).
 *
 * Drawn like real latex balloons rather than the flat ones of the "balloons"
 * decoration (FloatingBalloons.tsx): a lit body shaded in a darker tone of
 * its own colour, a bright highlight and a soft reflection, a tied knot, a
 * string that trails behind the swaying body. Colours: the invitation's own,
 * plus party colours that are neither lost on its background nor too close
 * to its colours.
 *
 * Purely decorative: drawn behind the page's content (the parent must give
 * it a stacking context, see `zIndex`), no pointer events, hidden from screen
 * readers, clipped to the screen, and not shown at all to people who ask for
 * reduced motion.
 */

const PARTY = ["#E63946", "#F4B942", "#4ECDC4", "#F28CB1", "#7BC96F"];

export interface RisingBalloon {
  id: number;
  /** Left edge, % of the screen width. */
  x: number;
  /** Width in px. */
  size: number;
  colour: string;
  delay: number;
  duration: number;
  /** Sideways drift over the whole rise, px. */
  drift: number;
  /** Sway: tilt in degrees, and seconds per swing. */
  tilt: number;
  swing: number;
}

/** The release on opening: this many at once, then the stragglers. */
export const RELEASE_COUNT = 9;
export const STRAGGLER_DELAYS = [10, 20, 30, 42];
/** The smaller release when the guest confirms. */
export const CONFIRM_COUNT = 7;

type Rgb = [number, number, number];

function parseHex(colour: string): Rgb | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (ch) => ch + ch) : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A balloon's own colour, darkened: the shade at its edge and its knot. */
export function shadeOf(colour: string, amount = 0.38): string | null {
  const rgb = parseHex(colour);
  if (!rgb) return null;
  return "#" + rgb.map((v) => Math.round(v * (1 - amount)).toString(16).padStart(2, "0")).join("");
}

/**
 * The balloons' colours: the invitation's primary and secondary when they
 * show against its background, then party colours that show and aren't
 * near-twins of one already chosen (so a navy-and-gold invitation gets gold,
 * coral and one cool accent, not two yellows and two reds). Always at least
 * three colours.
 */
export function balloonColours(primary: string, secondary: string, bg: string): string[] {
  const ground = parseHex(bg);
  const chosen: string[] = [];
  const seen: Rgb[] = [];
  const visible = (rgb: Rgb) => !ground || contrast(rgb, ground) >= 1.5;
  for (const colour of [primary, secondary]) {
    const rgb = parseHex(colour);
    if (!rgb) {
      if (!chosen.includes(colour)) chosen.push(colour);
      continue;
    }
    if (visible(rgb) && !seen.some((s) => distance(s, rgb) < 40)) {
      chosen.push(colour);
      seen.push(rgb);
    }
  }
  for (const colour of PARTY) {
    const rgb = parseHex(colour)!;
    if (visible(rgb) && !seen.some((s) => distance(s, rgb) < 85)) {
      chosen.push(colour);
      seen.push(rgb);
    }
  }
  for (const colour of PARTY) {
    if (chosen.length >= 3) break;
    if (!chosen.includes(colour)) chosen.push(colour);
  }
  return chosen;
}

/** Shuffled with the given random source (Fisher-Yates). */
function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * One release: `count` balloons let go together (within ~2.5 s), spread
 * across the width in shuffled lanes so neighbours never rise in step, plus
 * the stragglers when `stragglers` is set. Pure (seeded), so it can be
 * computed during render.
 */
export function makeBalloons(colours: string[], random: () => number, { count = RELEASE_COUNT, stragglers = true } = {}): RisingBalloon[] {
  const lanes = shuffled(Array.from({ length: count }, (_, i) => i), random);
  const balloon = (id: number, x: number, delay: number, duration: number): RisingBalloon => ({
    id,
    x,
    size: Math.round(40 + random() * 24),
    colour: colours[id % colours.length],
    delay,
    duration,
    drift: Math.round(10 + random() * 30) * (random() < 0.5 ? -1 : 1),
    tilt: Math.round(5 + random() * 5),
    swing: 2.6 + random() * 1.4,
  });
  const released = lanes.map((lane, i) =>
    balloon(i, Math.min(86, (lane / count) * 88 + random() * 5), i * 0.28 + random() * 0.3, 8 + random() * 3),
  );
  if (!stragglers) return released;
  return [
    ...released,
    ...STRAGGLER_DELAYS.map((delay, i) => balloon(count + i, 8 + random() * 76, delay + random() * 2, 12 + random() * 3)),
  ];
}

/** Alternate sides: spread over a wide screen's margin; on a phone, half off
 * the edge, where only the page's own margin is. */
function edgePosition(b: RisingBalloon): React.CSSProperties {
  const offset = `max(${Math.round(b.size * -0.6)}px, min(${Math.round((b.x % 40) * 0.7)}vw, calc(50vw - 520px)))`;
  return b.id % 2 ? { right: offset } : { left: offset };
}

function Balloon({ colour, width, tilt, swing }: { colour: string; width: number; tilt: number; swing: number }) {
  const id = useId().replace(/:/g, "");
  const body = `rb-body-${id}`;
  const shine = `rb-shine-${id}`;
  const shade = shadeOf(colour);
  return (
    <svg width={width} height={width * 2.6} viewBox="0 0 60 156" style={{ display: "block", overflow: "visible" }}>
      <defs>
        <radialGradient id={body} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="18%" stopColor={colour} />
          <stop offset="70%" stopColor={colour} />
          {shade ? <stop offset="100%" stopColor={shade} /> : <stop offset="100%" stopColor="#000" stopOpacity="0.3" />}
        </radialGradient>
        <radialGradient id={shine} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* String: swings from the knot a beat behind the body, so it trails. */}
      <g className="vitana-balloon-string" style={{ animationDuration: `${swing}s`, animationDelay: `${-swing * 0.35}s`, ["--tilt" as string]: `${tilt * 1.4}deg` }}>
        <path d="M30 76 C26 88 35 98 29 110 C24 121 34 130 29 142 C27 148 31 152 30 156" fill="none" stroke={shade ?? colour} strokeOpacity="0.55" strokeWidth="0.9" />
      </g>
      {/* Knot. */}
      <path d="M26 77 Q30 71 34 77 Q30 75 26 77 Z" fill={shade ?? colour} />
      {/* Body: rounder at the top, tapering to the knot, like a real balloon. */}
      <path d="M30 2 C47 2 58 16 58 32 C58 50 44 66 32 72 L28 72 C16 66 2 50 2 32 C2 16 13 2 30 2 Z" fill={`url(#${body})`} />
      {/* Soft reflected light on the far side, and the bright highlight. */}
      <ellipse cx="44" cy="44" rx="5" ry="10" fill="#fff" fillOpacity="0.12" transform="rotate(25 44 44)" />
      <ellipse cx="19" cy="18" rx="7" ry="11" fill={`url(#${shine})`} transform="rotate(-28 19 18)" />
      <ellipse cx="17" cy="15" rx="2" ry="3.2" fill="#fff" fillOpacity="0.9" transform="rotate(-28 17 15)" />
    </svg>
  );
}

const CSS = `
.vitana-rising-balloons { --rise: calc(-100vh - 100%); }
@supports (height: 100lvh) { .vitana-rising-balloons { --rise: calc(-100lvh - 100%); } }
@keyframes vitana-balloon-rise {
  0% { transform: translate3d(0, 0, 0); opacity: 0; }
  4% { opacity: 0.95; }
  100% { transform: translate3d(var(--drift), var(--rise), 0); opacity: 0.95; }
}
@keyframes vitana-balloon-sway {
  from { transform: translateX(-14px) rotate(calc(var(--tilt) * -1)); }
  to { transform: translateX(14px) rotate(var(--tilt)); }
}
@keyframes vitana-balloon-string {
  from { transform: rotate(var(--tilt)); }
  to { transform: rotate(calc(var(--tilt) * -1)); }
}
.vitana-balloon-string { transform-box: view-box; transform-origin: 30px 76px; animation: vitana-balloon-string ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .vitana-rising-balloons { display: none; } }
`;

interface RisingBalloonsProps {
  primary: string;
  secondary: string;
  /** The invitation's background, to leave out colours that would vanish on it. */
  bg: string;
  /** Lets the balloons go: the invitation has been opened. */
  started: boolean;
  /** Turning true lets a second, smaller release go (the guest confirmed). */
  celebrate?: boolean;
  /** Kept to the sides of the page, clear of the text, with no stragglers
   * (templates with a `setup`); otherwise they rise across the whole width. */
  edges?: boolean;
  /** Stacking within the positioned box it sits in; -1 keeps it under the page's content (the box must be `isolation: isolate`). */
  zIndex?: number;
}

export default function RisingBalloons({ primary, secondary, bg, started, celebrate = false, edges = false, zIndex }: RisingBalloonsProps) {
  // Each time `celebrate` turns true, a new release (adjusting state while
  // rendering, as React recommends, rather than in an effect).
  const [wasCelebrating, setWasCelebrating] = useState(celebrate);
  const [release, setRelease] = useState(0);
  if (celebrate !== wasCelebrating) {
    setWasCelebrating(celebrate);
    if (celebrate && started) setRelease((n) => n + 1);
  }

  const colours = balloonColours(primary, secondary, bg);
  // Seeded per release, so each looks different but the render stays pure.
  const balloons = makeBalloons(colours, seededRandom(3 + release), release === 0 ? { stragglers: !edges } : { count: CONFIRM_COUNT, stragglers: false });

  if (!started) return null;
  return (
    <div key={release} aria-hidden="true" className="vitana-rising-balloons" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex, overflow: "hidden" }}>
      {balloons.map((b) => (
        <div
          key={b.id}
          className="vitana-rising-balloon"
          style={{
            position: "absolute",
            ...(edges ? edgePosition(b) : { left: `${b.x}%` }),
            top: "100%",
            animation: `vitana-balloon-rise ${b.duration}s linear ${b.delay}s 1 both`,
            ["--drift" as string]: `${edges ? 0 : b.drift}px`,
          }}
        >
          {/* Sways about the knot, so the body rocks and the string hangs. */}
          <div style={{ animation: `vitana-balloon-sway ${b.swing}s ease-in-out ${-b.swing * (b.id % 3) / 3}s infinite alternate`, transformOrigin: "50% 47%", ["--tilt" as string]: `${b.tilt}deg` }}>
            <Balloon colour={b.colour} width={b.size} tilt={b.tilt} swing={b.swing} />
          </div>
        </div>
      ))}
      <style>{CSS}</style>
    </div>
  );
}

/** Small seeded PRNG (mulberry32), the same one SpecialEffects uses. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
