/**
 * WCAG contrast, for text put on colours nobody checked together: a template's
 * main colour in the other theme, or one the couple picked. Shared by the
 * invitation's own colours (invite-colors.ts) and the birthday calendar
 * (BirthdayCalendar.tsx), which nudges its own copy of a colour.
 */

function parseHex(colour: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(colour.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** The WCAG contrast ratio of two #rrggbb colours (21 for anything unreadable as hex, so it's left alone). */
export function contrastRatio(a: string, b: string): number {
  const ca = parseHex(a), cb = parseHex(b);
  if (!ca || !cb) return 21;
  const la = luminance(ca), lb = luminance(cb);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const toHex = (rgb: number[]) => "#" + rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();

/**
 * `colour`, darkened (or lightened, against something darker) in small steps
 * until it has at least `min` contrast with `other`; as it is when it already
 * does, or when either isn't a #rrggbb colour.
 */
export function readableOn(colour: string, other: string, min: number): string {
  const c = parseHex(colour), o = parseHex(other);
  if (!c || !o || contrastRatio(colour, other) >= min) return colour;
  const away = luminance(o) > luminance(c) ? 0 : 255;
  // White on white has nowhere lighter to go: then the other way.
  const target = contrastRatio(toHex([away, away, away]), other) >= 3 ? away : 255 - away;
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const next = toHex(c.map((v) => v + (target - v) * t));
    if (contrastRatio(next, other) >= min) return next;
  }
  return toHex([target, target, target]);
}

/** `colour` with only `share` of it left in `other`: a tint over white, a shade over black. As it is when either isn't #rrggbb. */
export function mixed(colour: string, other: string, share: number): string {
  const c = parseHex(colour), o = parseHex(other);
  return c && o ? toHex(c.map((v, i) => o[i] + (v - o[i]) * share)) : colour;
}

/** What to write on a filled `colour`: white, or the same colour taken nearly to black when white can't be read on it. */
export function inkOn(colour: string): string {
  const c = parseHex(colour);
  if (!c || contrastRatio("#FFFFFF", colour) >= 3) return "#FFFFFF";
  return toHex(c.map((v) => v * 0.15));
}

/**
 * `colour` made deep enough for white to read on it, keeping its hue and
 * strength: a pale pink goes back to the crimson it was lit from, where
 * readableOn() would turn it dusty. For large areas of the main colour.
 */
export function deepForWhite(colour: string): string {
  const c = parseHex(colour);
  if (!c || contrastRatio(colour, "#FFFFFF") >= 4.5) return colour;
  const [max, min] = [Math.max(...c), Math.min(...c)];
  const light = (max + min) / 510;
  // No stronger than 0.8, and a little past AA: a lit pink would come back neon.
  const strength = max === min ? 0 : Math.min(0.8, (max - min) / 255 / (1 - Math.abs(2 * light - 1)));
  for (let l = Math.round(light * 100); l > 0; l--) {
    const spread = strength * (1 - Math.abs((2 * l) / 100 - 1));
    const next = toHex(c.map((v) => (l / 100 - spread / 2 + (max === min ? 0 : ((v - min) / (max - min)) * spread)) * 255));
    if (contrastRatio(next, "#FFFFFF") >= 5.5) return next;
  }
  return "#000000";
}
