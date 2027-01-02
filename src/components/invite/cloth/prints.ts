/**
 * Capulana prints of our own, as SVG tiles, shared by the page (cloth/) and the
 * demo's pictures (scripts/demo-couples.mjs). No maker's pattern is copied.
 */
import type React from "react";

export const SAFFRON = "#F4A91F";
export const BRICK = "#C93A1C";
export const CREAM = "#FFF6E3";

/** How each print's tile is drawn over its ground, and its size. */
const TILES: [number, number, string][] = [
  // Ripples, with seeds between them.
  [96, 96, `<g><circle cx="48" cy="48" r="42" fill="${SAFFRON}"/><circle cx="48" cy="48" r="34" fill="${CREAM}"/><circle cx="48" cy="48" r="27" fill="${BRICK}"/><circle cx="48" cy="48" r="17" fill="${SAFFRON}"/><circle cx="48" cy="48" r="7" fill="${CREAM}"/></g><g fill="${CREAM}"><circle cx="0" cy="0" r="8"/><circle cx="96" cy="0" r="8"/><circle cx="0" cy="96" r="8"/><circle cx="96" cy="96" r="8"/></g>`],
  // Leaves in fours.
  [84, 84, `<g fill="${SAFFRON}"><path d="M0 0Q42 0 42 42Q0 42 0 0ZM84 84Q42 84 42 42Q84 42 84 84Z"/></g><g fill="${CREAM}"><path d="M84 0Q84 42 42 42Q42 0 84 0ZM0 84Q0 42 42 42Q42 84 0 84Z"/></g><g fill="${BRICK}"><path d="M8 8Q30 10 34 34Q10 30 8 8ZM76 76Q54 74 50 50Q74 54 76 76ZM76 8Q74 30 50 34Q54 10 76 8ZM8 76Q10 54 34 50Q30 74 8 76Z"/></g>`],
  // Waves with dots.
  [72, 60, `<path d="M0 22L18 4L36 22L54 4L72 22V36L54 18L36 36L18 18L0 36Z" fill="${SAFFRON}"/><path d="M0 40L18 22L36 40L54 22L72 40V45L54 27L36 45L18 27L0 45Z" fill="${CREAM}"/><g fill="${BRICK}"><circle cx="0" cy="54" r="5"/><circle cx="36" cy="54" r="5"/><circle cx="72" cy="54" r="5"/></g>`],
  // Fans.
  [90, 45, `<g><circle cx="45" cy="45" r="42" fill="${CREAM}"/><circle cx="45" cy="45" r="33" fill="${BRICK}"/><circle cx="45" cy="45" r="23" fill="${SAFFRON}"/></g><path d="M45 45L16 22M45 45L30 11M45 45V6M45 45L60 11M45 45L74 22" stroke="${CREAM}" stroke-width="2.5"/>`],
];
/** The border every capulana has: teeth between two lines. */
const EDGE: [number, number, string] = [40, 48, `<path d="M0 5H40M0 43H40" stroke="${SAFFRON}" stroke-width="5"/><path d="M0 38L20 12L40 38Z" fill="${CREAM}"/><path d="M11 38L20 26L29 38Z" fill="${BRICK}"/>`];

const uri = ([w, h, body]: [number, number, string], ground: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${ground}"/>${body}</svg>`)}")`;

export const PRINTS = TILES.length;
/** A print woven in its ground's own shades, for where the loud ones need a rest. */
const quietly = ([w, h, body]: [number, number, string]): [number, number, string] => [w, h, body.replaceAll(SAFFRON, "rgba(255,255,255,0.16)").replaceAll(CREAM, "rgba(255,255,255,0.22)").replaceAll(BRICK, "rgba(0,0,0,0.2)")];
/** Print `i` as a CSS background, `size` px wide per tile (its own size by default). */
export function print(i: number, ground: string, size?: number, quiet = false) {
  const own = TILES[i % TILES.length];
  const tile = quiet ? quietly(own) : own;
  const w = size ?? tile[0];
  return { backgroundColor: ground, backgroundImage: uri(tile, ground), backgroundSize: `${w}px ${(w * tile[1]) / tile[0]}px` };
}
/** The print of the day's moment `i`: one loud, then two quiet, on the cloth's two grounds in turn. */
export const momentPrint = (i: number, ground: string, size: number) => print(i + 1, i % 2 ? BRICK : ground, size, i % 3 !== 0);
/** The zigzag print in one ink on nothing: the screentone of a manga drawn here (panels/). */
export const inkPrint = (ink: string, size = 54): React.CSSProperties => {
  const [w, h, tile] = TILES[2];
  return { backgroundImage: uri([w, h, tile.replaceAll(SAFFRON, ink).replaceAll(CREAM, ink).replaceAll(BRICK, ink)], "none"), backgroundSize: `${size}px ${(size * h) / w}px` };
};
export const edgeImage = (ground: string) => uri(EDGE, ground);
/** The same print as an SVG pattern, for a drawing, in other `inks` if it needs them. */
export function printPattern(id: string, i: number, ground: string, scale = 1, inks: [string, string, string] = [SAFFRON, CREAM, BRICK]) {
  const [w, h, tile] = TILES[i % TILES.length];
  const body = tile.replaceAll(SAFFRON, inks[0]).replaceAll(CREAM, inks[1]).replaceAll(BRICK, inks[2]);
  return `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})"><rect width="${w}" height="${h}" fill="${ground}"/>${body}</pattern>`;
}
