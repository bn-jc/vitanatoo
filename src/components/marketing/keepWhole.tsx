/** Names with a hyphen that a line must not break in two. */
const NAMES = /(M-Pesa|e-Mola)/;

/** The text with those names kept on one line. */
export function keepWhole(text: string) {
  return text.split(NAMES).map((part, i) => (i % 2 ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : part));
}
