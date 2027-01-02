"use client";
import React, { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import type { InviteColors } from "@/lib/invitations";

/** Marks the number on the page, so the guest only has to press it. */
function selectText(id: string) {
  const el = document.getElementById(id);
  const selection = window.getSelection();
  if (!el || !selection) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  selection.removeAllRanges();
  selection.addRange(range);
}

/** WhatsApp's and Instagram's own browsers may refuse the clipboard: then the older way, on the marked number. */
async function copyNumber(number: string, numberId: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(number);
    return true;
  } catch {
    selectText(numberId);
    try { return document.execCommand("copy"); } catch { return false; }
  }
}

interface CopyNumberButtonProps {
  number: string;
  /** The id of the element that shows the number. */
  numberId: string;
  c: InviteColors;
  /** Square corners, as the magazine layout has. */
  square?: boolean;
  /** Beside the number in a list row: shorter words, and no gap for the message until there is one. */
  inRow?: boolean;
}

/**
 * Copies a gift account's number, and says so only when it did: someone is
 * about to paste it into M-Pesa. When it can't, the number is left marked with
 * what to do next.
 */
export default function CopyNumberButton({ number, numberId, c, square = false, inRow = false }: CopyNumberButtonProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    const copied = await copyNumber(number, numberId);
    setResult(copied ? "copied" : "failed");
    if (copied) timer.current = window.setTimeout(() => setResult(null), 2500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: square || inRow ? "flex-start" : "center", gap: inRow && result !== "failed" ? 0 : "0.5rem" }}>
      <button
        type="button"
        onClick={copy}
        // Starts with the words on it, so voice control finds it by them.
        aria-label={`${result === "copied" ? "Copiado" : "Copiar número"} ${number}`}
        style={{
          display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
          minHeight: 44, padding: "0 1.25rem", borderRadius: square ? 0 : 999,
          background: "none", border: `1px solid ${c.primary}${square ? "" : "80"}`, color: c.primary,
          fontFamily: "inherit", fontSize: "0.95rem", fontWeight: 700, cursor: "pointer", touchAction: "manipulation",
        }}
      >
        {result === "copied" ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        {result === "copied" ? "Copiado" : inRow ? "Copiar" : "Copiar número"}
      </button>
      <p role="status" style={{ margin: 0, color: c.text, fontSize: "0.9rem", lineHeight: 1.5 }}>
        {result === "failed" ? "Não deu para copiar. Carregue no número marcado e escolha “Copiar”." : ""}
        {result === "copied" && <span className="sr-only">Número copiado</span>}
      </p>
    </div>
  );
}
