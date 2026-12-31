/**
 * The safari's animals: faces drawn by us around 0,0 and about 200 wide, as SVG
 * markup, so the page (Safari.tsx) and the demo's pictures (scripts/demo-safari.mjs)
 * show the same ones. Fixed text, never anything typed by anyone.
 */
const INK = "#2B1D12";
const eyes = (x: number, y: number, r = 10) => `<circle cx="${-x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${-x + 3}" cy="${y - 4}" r="${r / 3}" fill="#fff"/><circle cx="${x + 3}" cy="${y - 4}" r="${r / 3}" fill="#fff"/>`;
const both = (body: string) => `${body}<g transform="scale(-1 1)">${body}</g>`;

const giraffe = `
  ${both(`<path d="M40-74C70-108 108-96 104-76C96-54 62-50 44-58Z" fill="#E8A33A"/><path d="M52-72C70-90 92-84 92-76C84-66 66-62 54-64Z" fill="#8A4B1D"/><path d="M20-84L26-126" stroke="#E8A33A" stroke-width="11" stroke-linecap="round"/><circle cx="27" cy="-130" r="12" fill="#5B3014"/>`)}
  <path d="M-54-70Q0-104 54-70Q62-20 46 22Q56 84 0 90Q-56 84-46 22Q-62-20-54-70Z" fill="#F2B64C"/>
  <path d="M-16-82Q0-90 14-80L8-54L-12-56ZM-50-34L-30-44L-28-20L-48-12ZM50-34L30-44L28-20L48-12ZM-12-34L12-34L8-14L-10-16Z" fill="#8A4B1D"/>
  <path d="M-48 34Q0 14 48 34Q54 86 0 90Q-54 86-48 34Z" fill="#FBE3B4"/><ellipse cx="-17" cy="44" rx="6" ry="8" fill="#8A4B1D"/><ellipse cx="17" cy="44" rx="6" ry="8" fill="#8A4B1D"/>
  <path d="M-20 66Q0 80 20 66" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${eyes(42, -6)}`;

const elephant = `
  ${both(`<path d="M50-54C96-104 146-66 134-4C126 44 78 56 54 26Z" fill="#7F8C98"/><path d="M62-36C92-68 120-48 114-6C108 24 80 32 66 14Z" fill="#E7A9A0"/><path d="M34 40Q40 72 60 74Q50 54 50 34Z" fill="#fff"/>`)}
  <path d="M-62-34Q-58-92 0-92Q58-92 62-34Q64 18 36 40Q30 48 28 76Q26 104 48 104Q66 104 64 88L46 88Q44 126 10 124Q-24 120-26 66Q-28 46-38 38Q-64 18-62-34Z" fill="#98A6B3"/>
  <path d="M-22 66Q0 74 26 66M-20 86Q0 92 26 86M-34-52Q0-64 34-52" fill="none" stroke="#7F8C98" stroke-width="5" stroke-linecap="round"/>${eyes(33, -16)}`;

const lion = `
  ${Array.from({ length: 14 }, (_, i) => `<ellipse cx="0" cy="-82" rx="27" ry="36" fill="${i % 2 ? "#A4481A" : "#C25A1E"}" transform="rotate(${(i * 360) / 14})"/>`).join("")}
  ${both(`<circle cx="50" cy="-56" r="20" fill="#F0AE45"/><circle cx="50" cy="-56" r="10" fill="#A4481A"/>`)}
  <circle r="74" fill="#F6BE58"/><path d="M0 14Q-46 4-42 40Q-32 66 0 64Q32 66 42 40Q46 4 0 14Z" fill="#FFF0CF"/>
  <path d="M-18 8Q0-2 18 8Q12 28 0 30Q-12 28-18 8Z" fill="${INK}"/><path d="M0 30V40M-22 40Q-10 54 0 40Q10 54 22 40" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
  <path d="M-40 32H-58M-38 42L-54 48M40 32H58M38 42L54 48" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${eyes(30, -14)}`;

const zebra = `
  ${both(`<path d="M34-68C40-116 70-120 72-94C72-72 58-56 48-52Z" fill="#fff"/><path d="M44-72C48-98 60-104 62-92C62-78 54-68 50-64Z" fill="${INK}"/>`)}
  <path d="M-12-70L-22-128L-6-112L0-134L8-112L22-128L12-70Z" fill="${INK}"/>
  <path d="M-54-60Q0-92 54-60Q58-14 42 24Q54 88 0 92Q-54 88-42 24Q-58-14-54-60Z" fill="#fff"/>
  <path d="M-10-76L0-44L10-76ZM-56-46L-26-34L-56-28ZM56-46L26-34L56-28ZM-54-6L-28-2L-48 12ZM54-6L28-2L48 12ZM-8-36L0-10L8-36Z" fill="${INK}"/>
  <path d="M-44 36Q0 18 44 36Q52 88 0 92Q-52 88-44 36Z" fill="#3E3128"/><ellipse cx="-16" cy="50" rx="6" ry="8" fill="#fff" opacity=".75"/><ellipse cx="16" cy="50" rx="6" ry="8" fill="#fff" opacity=".75"/>
  <path d="M-16 70Q0 80 16 70" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${eyes(36, -14)}`;

export const ANIMALS = [giraffe, elephant, lion, zebra];

/** A whole giraffe, in one colour, its feet on 0,0 and 300 tall. */
export const GIRAFFE = `<path d="M-52 0L-46-120Q-60-160-20-172Q24-178 44-196L84-286Q82-300 92-300L96-312L101-300Q112-300 116-288L140-274Q144-262 130-262L104-264L74-176Q70-140 60-122L62 0H48L42-104Q10-92-22-104L-36 0Z"/><path d="M-50-150Q-70-120-64-92" fill="none" stroke="currentColor" stroke-width="6"/>`;
/** An acacia, in one colour, standing on 0,0. */
export const ACACIA = `<path d="M-9 0Q-4-60-12-92L-64-142L-56-148L-6-108L10-150L20-146L6-96Q2-50 11 0Z"/><path d="M-130-142Q-126-172-84-172Q-66-200-18-196Q22-214 58-190Q108-190 116-160Q136-156 128-142Q0-130-130-142Z"/>`;
/** An embondeiro (baobab), in one colour, standing on 0,0. */
export const EMBONDEIRO = `<path d="M-46 4Q-30-50-38-112Q-50-142-96-158L-92-167Q-54-156-32-140Q-38-178-68-204L-61-211Q-26-186-16-148Q-14-190-8-226H4Q4-186 14-148Q28-184 62-206L68-199Q40-174 30-140Q52-156 94-166L97-157Q52-142 38-112Q30-50 48 4Z"/><g><ellipse cx="-98" cy="-168" rx="30" ry="13"/><ellipse cx="-68" cy="-214" rx="30" ry="14"/><ellipse cx="-2" cy="-234" rx="36" ry="15"/><ellipse cx="68" cy="-210" rx="30" ry="14"/><ellipse cx="100" cy="-168" rx="30" ry="13"/></g>`;
