"use client";
import React, { useRef } from "react";
import { Bold, Italic, AlignLeft, AlignCenter, AlignRight } from "lucide-react";

type TextAreaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">;

interface RichTextAreaProps extends TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  /** Also offer left/centre/right per paragraph (`[center]` line prefix). */
  align?: boolean;
}

const toolStyle: React.CSSProperties = { padding: "0.4rem 0.6rem" };

/**
 * A textarea with a Negrito/Itálico toolbar (and, with `align`, paragraph
 * alignment) writing the story syntax of src/lib/richText.tsx: **bold**,
 * *italic*, `[center]` lines. The invitation renders it with
 * renderFormattedText(); plain-text outputs use stripFormatting().
 */
export default function RichTextArea({ value, onChange, align = false, ...textarea }: RichTextAreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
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
        {align && (
          <>
            <span style={{ width: 1, background: "hsl(var(--border))", margin: "0 0.15rem" }} />
            <button type="button" className="btn btn-ghost" style={toolStyle} title="Alinhar à esquerda" aria-label="Alinhar à esquerda" onMouseDown={(e) => e.preventDefault()} onClick={() => alignLine("left")}><AlignLeft size={14} /></button>
            <button type="button" className="btn btn-ghost" style={toolStyle} title="Centralizar" aria-label="Centralizar" onMouseDown={(e) => e.preventDefault()} onClick={() => alignLine("center")}><AlignCenter size={14} /></button>
            <button type="button" className="btn btn-ghost" style={toolStyle} title="Alinhar à direita" aria-label="Alinhar à direita" onMouseDown={(e) => e.preventDefault()} onClick={() => alignLine("right")}><AlignRight size={14} /></button>
          </>
        )}
      </div>
      <textarea ref={ref} {...textarea} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />
    </>
  );
}
