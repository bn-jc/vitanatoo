/**
 * Decorative background patterns a template can opt into
 * (`Template.styles.pattern`). Drawn as a small inline SVG tile in the
 * invitation's own colors — so it follows a couple's custom palette — and
 * kept faint so it never competes with the text on top of it.
 */
export type TemplatePattern = 'capulana';

interface PatternColors {
  primary: string;
  secondary: string;
}

/** A 60×60 tile of nested diamonds and dots, after the geometric borders of
 * Mozambican capulana prints. */
function capulanaTile({ primary, secondary }: PatternColors): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60">`
    + `<g fill="none" stroke-width="1.5">`
    + `<path d="M30 4 56 30 30 56 4 30Z" stroke="${primary}" stroke-opacity=".12"/>`
    + `<path d="M30 16 44 30 30 44 16 30Z" stroke="${secondary}" stroke-opacity=".22"/>`
    + `</g>`
    + `<g fill="${primary}" fill-opacity=".14">`
    + `<circle cx="30" cy="30" r="3"/>`
    + `<circle cx="0" cy="0" r="3"/><circle cx="60" cy="0" r="3"/>`
    + `<circle cx="0" cy="60" r="3"/><circle cx="60" cy="60" r="3"/>`
    + `</g></svg>`;
}

/** CSS `background-image` value for `pattern`, drawn in `colors`. */
export function patternBackground(pattern: TemplatePattern, colors: PatternColors): string {
  const svg = pattern === 'capulana' ? capulanaTile(colors) : '';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
