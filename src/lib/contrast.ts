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
  const target = luminance(o) > luminance(c) ? 0 : 255;
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const next = toHex(c.map((v) => v + (target - v) * t));
    if (contrastRatio(next, other) >= min) return next;
  }
  return toHex([target, target, target]);
}

/** What to write on a filled `colour`: white, or the same colour taken nearly to black when white can't be read on it. */
export function inkOn(colour: string): string {
  const c = parseHex(colour);
  if (!c || contrastRatio("#FFFFFF", colour) >= 3) return "#FFFFFF";
  return toHex(c.map((v) => v * 0.15));
}
