import React from "react";
import type { InviteColors } from "@/lib/invitation-model";

export type TextAlign = "left" | "center" | "right";

/**
 * The two inline-format dialects the app renders:
 * - "story": the invitation's own texts (Settings > Textos) — **bold**, *italic*,
 *   and [cor:principal]colour[/cor] in one of the invitation's own colours.
 * - "whatsapp": guest messages, shown the way WhatsApp itself will show
 *   them — *bold*, _italic_, ~strikethrough~.
 * They differ on purpose: the same `*x*` is italic in a story but bold on
 * WhatsApp, and couples' live stories already rely on the story syntax.
 * Neither format spans a line break, matching WhatsApp; callers keep line
 * breaks visible with `white-space: pre-wrap`.
 */
export type FormatSyntax = "story" | "whatsapp";

// Capture groups, in order: 1 colour name, 2 coloured text, 3 bold, 4 italic, 5 strikethrough.
const FORMAT_RE: Record<FormatSyntax, RegExp> = {
  story: /\[cor:(principal|secundaria|texto|suave)\](.+?)\[\/cor\]|\*\*(.+?)\*\*|\*(.+?)\*/g,
  whatsapp: /(?!)()()|\*(.+?)\*|_(.+?)_|~(.+?)~/g,
};

/** A colour the owner can give part of a story-syntax text: always one of
 * the invitation's own, so it follows the template, the couple's custom
 * colours and the guest's light/dark mode. Written `[cor:principal]…[/cor]`. */
export type TextColour = "principal" | "secundaria" | "texto" | "suave";

export const TEXT_COLOURS: { key: TextColour; label: string; pick: (c: InviteColors) => string }[] = [
  { key: "principal", label: "Cor principal", pick: (c) => c.primary },
  { key: "secundaria", label: "Cor secundária", pick: (c) => c.secondary },
  { key: "texto", label: "Cor do texto", pick: (c) => c.text },
  { key: "suave", label: "Cor suave", pick: (c) => c.muted },
];

const ALIGN_PREFIX_RE = /^\[(left|center|right)\]\s*/;

/**
 * Renders `text`'s inline formatting (see FormatSyntax) as React nodes.
 * Formatting inherits the surrounding colour; a story's `[cor:…]` text takes
 * that colour from `colors` (the invitation's), or stays as it is without it.
 */
export function renderFormattedText(text: string, syntax: FormatSyntax = "story", colors?: InviteColors): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  // Story marks may nest (bold inside a colour, and so on); WhatsApp's don't.
  const inner = (t: string) => (syntax === "story" ? renderFormattedText(t, syntax, colors) : t);

  for (const match of text.matchAll(new RegExp(FORMAT_RE[syntax]))) {
    if (match.index! > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const [, colour, coloured, bold, italic, strike] = match;
    if (colour !== undefined && coloured !== undefined) {
      const value = colors ? TEXT_COLOURS.find((x) => x.key === colour)?.pick(colors) : undefined;
      parts.push(<span key={key++} style={value ? { color: value } : undefined}>{inner(coloured)}</span>);
    } else if (bold !== undefined) parts.push(<strong key={key++}>{inner(bold)}</strong>);
    else if (italic !== undefined) parts.push(<em key={key++}>{inner(italic)}</em>);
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

const STRIP_RE = /\[cor:(?:principal|secundaria|texto|suave)\](.+?)\[\/cor\]|\*\*(.+?)\*\*|\*(.+?)\*/g;

/** `text` without its story-syntax marks (the `[center]`-style line prefixes,
 * the bold and italic asterisks and the colour tags), for places that can
 * only draw plain text: the keepsake PDF, images, previews. Line breaks are kept. */
export function stripFormatting(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      let out = line.replace(ALIGN_PREFIX_RE, "");
      // Marks can nest (bold inside a colour): strip until nothing's left.
      for (let prev = ""; prev !== out; ) { prev = out; out = out.replace(STRIP_RE, "$1$2$3"); }
      return out;
    })
    .join("\n");
}
