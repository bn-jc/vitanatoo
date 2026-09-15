import React from "react";

export type TextAlign = "left" | "center" | "right";

const INLINE_FORMAT_RE = /\*\*(.+?)\*\*|\*(.+?)\*/g;
const ALIGN_PREFIX_RE = /^\[(left|center|right)\]\s*/;

/** Renders a minimal markdown-lite subset (**bold**, *italic*) as React nodes. */
export function renderFormattedText(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_FORMAT_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined) {
      parts.push(<strong key={key++}>{match[1]}</strong>);
    } else {
      parts.push(<em key={key++}>{match[2]}</em>);
    }
    lastIndex = INLINE_FORMAT_RE.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

/** Splits a leading `[center]`/`[right]` line marker off a paragraph. Unmarked = left. */
export function parseParagraphAlign(paragraph: string): { align: TextAlign; text: string } {
  const match = paragraph.match(ALIGN_PREFIX_RE);
  if (!match) return { align: "left", text: paragraph };
  return { align: match[1] as TextAlign, text: paragraph.slice(match[0].length) };
}
