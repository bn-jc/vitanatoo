/**
 * Splits a short text into plain and emphasised parts: words the owner wraps
 * in double asterisks (`**Anniyah Ndzalama**`) are emphasised. A lone or
 * unclosed `**`, or an empty `****`, stays as typed.
 */
export type TextPart = { text: string; strong: boolean };

export function emphasisParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const inner = m[1].trim();
    if (!inner) continue;
    if (m.index > last) parts.push({ text: text.slice(last, m.index), strong: false });
    parts.push({ text: inner, strong: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), strong: false });
  return parts;
}
