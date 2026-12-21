import React from "react";

export type TextAlign = "left" | "center" | "right";

/**
 * The two inline-format dialects the app renders:
 * - "story": the invitation's own texts (Settings > Textos) — **bold**, *italic*.
 * - "whatsapp": guest messages, shown the way WhatsApp itself will show
 *   them — *bold*, _italic_, ~strikethrough~.
 * They differ on purpose: the same `*x*` is italic in a story but bold on
 * WhatsApp, and couples' live stories already rely on the story syntax.
 * Neither format spans a line break, matching WhatsApp; callers keep line
 * breaks visible with `white-space: pre-wrap`.
 */
export type FormatSyntax = "story" | "whatsapp";

// Capture groups, in order: 1 bold, 2 italic, 3 strikethrough.
const FORMAT_RE: Record<FormatSyntax, RegExp> = {
  story: /\*\*(.+?)\*\*|\*(.+?)\*/g,
  whatsapp: /\*(.+?)\*|_(.+?)_|~(.+?)~/g,
};

const ALIGN_PREFIX_RE = /^\[(left|center|right)\]\s*/;

/** Renders `text`'s inline formatting (see FormatSyntax) as React nodes. Formatting inherits the surrounding colour. */
export function renderFormattedText(text: string, syntax: FormatSyntax = "story"): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(FORMAT_RE[syntax])) {
    if (match.index! > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const [, bold, italic, strike] = match;
    if (bold !== undefined) parts.push(<strong key={key++}>{bold}</strong>);
    else if (italic !== undefined) parts.push(<em key={key++}>{italic}</em>);
    else parts.push(<s key={key++}>{strike}</s>);
    lastIndex = match.index! + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

/** Splits a leading `[center]`/`[right]` line marker off a paragraph. Unmarked = left. */
export function parseParagraphAlign(paragraph: string): { align: TextAlign; text: string } {
  const match = paragraph.match(ALIGN_PREFIX_RE);
  if (!match) return { align: "left", text: paragraph };
  return { align: match[1] as TextAlign, text: paragraph.slice(match[0].length) };
}

/** `text` without its story-syntax marks (the `[center]`-style line prefixes
 * and the bold and italic asterisks), for places that can only draw plain
 * text: the keepsake PDF, images, previews. Line breaks are kept. */
export function stripFormatting(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(ALIGN_PREFIX_RE, "").replace(FORMAT_RE.story, "$1$2"))
    .join("\n");
}
