"use client";
import React, { useRef, useState } from "react";
import { Bold, Italic, AlignLeft, AlignCenter, AlignRight, Palette, X } from "lucide-react";
import type { InviteColors } from "@/lib/invitation-model";
import { TEXT_COLOURS, type TextColour } from "@/lib/richText";

type TextAreaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">;

interface RichTextAreaProps extends TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  /** Also offer left/centre/right per paragraph (`[center]` line prefix). */
  align?: boolean;
  /** The invitation's colours: shows a "Cor" button whose swatches are them. */
  colors?: InviteColors;
}

const toolStyle: React.CSSProperties = { padding: "0.4rem 0.6rem" };

/**
 * A textarea with a Negrito/Itálico toolbar (and, with `align`, paragraph
 * alignment) writing the story syntax of src/lib/richText.tsx: **bold**,
 * *italic*, `[center]` lines and, with `colors`, `[cor:principal]` text in
 * one of the invitation's own colours. The invitation renders it with
 * renderFormattedText(); plain-text outputs use stripFormatting().
 */
export default function RichTextArea({ value, onChange, align = false, colors, ...textarea }: RichTextAreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [colourOpen, setColourOpen] = useState(false);
  const limit = textarea.maxLength;

  const commit = (next: string, cursorStart: number, cursorEnd: number) => {
    if (limit !== undefined && next.length > limit) return;
    onChange(next);
    const el = ref.current;
    requestAnimationFrame(() => { if (!el) return; el.focus(); el.setSelectionRange(cursorStart, cursorEnd); });
  };

  const wrapSelection = (marker: string) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = value.slice(start, end);
    // Already wrapped in exactly this marker: unwrap it.
    const before = value.slice(start - marker.length, start);
    const after = value.slice(end, end + marker.length);
    const isWrapped = before === marker && after === marker && !(marker === "*" && (value[start - 2] === "*" || value[end + 1] === "*"));
    if (isWrapped) {
      commit(value.slice(0, start - marker.length) + selected + value.slice(end + marker.length), start - marker.length, end - marker.length);
      return;
    }
    commit(value.slice(0, start) + marker + selected + marker + value.slice(end), start + marker.length, end + marker.length);
  };

  /** Gives the selection one of the invitation's colours, or (null) takes its colour off. */
  const colourSelection = (colour: TextColour | null) => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const open = value.slice(0, start).match(/\[cor:\w+\]$/);
    const close = "[/cor]";
    if (open && value.slice(end, end + close.length) === close) {
      // Already coloured: swap the colour, or take it off.
      const from = start - open[0].length;
      const tag = colour ? `[cor:${colour}]` : "";
      const middle = value.slice(start, end);
      const next = value.slice(0, from) + tag + middle + (colour ? close : "") + value.slice(end + close.length);
      commit(next, from + tag.length, from + tag.length + middle.length);
    } else if (colour && end > start) {
      const tag = `[cor:${colour}]`;
      commit(value.slice(0, start) + tag + value.slice(start, end) + close + value.slice(end), start + tag.length, end + tag.length);
    }
    setColourOpen(false);
  };

  const alignLine = (where: "left" | "center" | "right") => {
    const el = ref.current;
    if (!el) return;
    const cursor = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", cursor - 1) + 1;
    const lineEndIdx = value.indexOf("\n", cursor);
    const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
    const line = value.slice(lineStart, lineEnd);
    const stripped = line.replace(/^\[(left|center|right)\]\s*/, "");
    const newLine = where === "left" ? stripped : `[${where}] ${stripped}`;
    const d = newLine.length - line.length;
    commit(value.slice(0, lineStart) + newLine + value.slice(lineEnd), cursor + d, cursor + d);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    const k = e.key.toLowerCase();
    if (k === "b") { e.preventDefault(); wrapSelection("**"); }
    else if (k === "i") { e.preventDefault(); wrapSelection("*"); }
  };

  return (
    <>
      <div role="toolbar" aria-label="Formatação do texto" aria-controls={textarea.id} style={{ display: "flex", gap: "0.4rem", marginBottom: "0.5rem" }}>
        <button type="button" className="btn btn-ghost" style={toolStyle} title="Negrito (Ctrl+B)" aria-label="Negrito" onMouseDown={(e) => e.preventDefault()} onClick={() => wrapSelection("**")}><Bold size={14} /></button>
        <button type="button" className="btn btn-ghost" style={toolStyle} title="Itálico (Ctrl+I)" aria-label="Itálico" onMouseDown={(e) => e.preventDefault()} onClick={() => wrapSelection("*")}><Italic size={14} /></button>
        {colors && (
          <button type="button" className="btn btn-ghost" style={toolStyle} title="Cor" aria-label="Cor" aria-expanded={colourOpen} onMouseDown={(e) => e.preventDefault()} onClick={() => setColourOpen((o) => !o)}><Palette size={14} /></button>
        )}
        {align && (
          <>
            <span style={{ width: 1, background: "hsl(var(--border))", margin: "0 0.15rem" }} />
            <button type="button" className="btn btn-ghost" style={toolStyle} title="Alinhar à esquerda" aria-label="Alinhar à esquerda" onMouseDown={(e) => e.preventDefault()} onClick={() => alignLine("left")}><AlignLeft size={14} /></button>
            <button type="button" className="btn btn-ghost" style={toolStyle} title="Centralizar" aria-label="Centralizar" onMouseDown={(e) => e.preventDefault()} onClick={() => alignLine("center")}><AlignCenter size={14} /></button>
            <button type="button" className="btn btn-ghost" style={toolStyle} title="Alinhar à direita" aria-label="Alinhar à direita" onMouseDown={(e) => e.preventDefault()} onClick={() => alignLine("right")}><AlignRight size={14} /></button>
          </>
        )}
      </div>
      {colors && colourOpen && (
        <div role="group" aria-label="Cores do convite" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem", marginBottom: "0.5rem" }}>
          {TEXT_COLOURS.map(({ key, label, pick }) => (
            <button key={key} type="button" className="btn btn-ghost" style={{ ...toolStyle, gap: "0.35rem", fontSize: "0.8rem" }} title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={() => colourSelection(key)}>
              <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: "50%", background: pick(colors), border: "1px solid hsl(var(--border))", flexShrink: 0 }} />
              {label.replace("Cor ", "")}
            </button>
          ))}
          <button type="button" className="btn btn-ghost" style={{ ...toolStyle, gap: "0.35rem", fontSize: "0.8rem" }} title="Tirar a cor" aria-label="Tirar a cor" onMouseDown={(e) => e.preventDefault()} onClick={() => colourSelection(null)}>
            <X size={14} /> Sem cor
          </button>
        </div>
      )}
      <textarea ref={ref} {...textarea} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />
    </>
  );
}
