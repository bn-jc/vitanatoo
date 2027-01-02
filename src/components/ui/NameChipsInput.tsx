"use client";
import React, { useRef, useState } from "react";
import { X, Plus } from "lucide-react";

/** Commas, semicolons and line breaks separate names, so a pasted list
 * ("Ana, Rui, Sara") becomes one chip each. */
const SEPARATORS = /[,;\n\r]+/;

interface NameChipsInputProps {
  names: string[];
  /** How many names fit; the field goes once they're all in. */
  max: number;
  onChange: (names: string[]) => void;
  /** Accessible name of the text field. */
  label: string;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  /** Any CSS colour, including `hsl(var(--p))`: tints are drawn with color-mix(). */
  colors: { accent: string; text: string; muted: string };
  inputClassName?: string;
  inputStyle?: React.CSSProperties;
  /** Centre the chips (the invite) rather than start-align them (the dashboard). */
  centered?: boolean;
}

/**
 * A list of names typed into one field: Enter, a comma or leaving the field
 * turns what was typed into a chip; × removes one, tapping it puts it back
 * in the field to fix, Backspace on an empty field does that to the last.
 * One field however many names the party has room for.
 */
export default function NameChipsInput({
  names, max, onChange, label, placeholder, maxLength = 100, disabled = false,
  colors, inputClassName, inputStyle, centered = false,
}: NameChipsInputProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const tint = (pct: number) => `color-mix(in srgb, ${colors.accent} ${pct}%, transparent)`;

  /** `base` plus whatever names `text` holds, as many as still fit. */
  const withAdded = (base: string[], text: string) => {
    const added = text.split(SEPARATORS).map((n) => n.trim().slice(0, maxLength)).filter(Boolean);
    return [...base, ...added].slice(0, max);
  };

  const commit = (text: string) => {
    const next = withAdded(names, text);
    if (next.length !== names.length) onChange(next);
    setDraft("");
  };

  const handleChange = (value: string) => {
    if (!SEPARATORS.test(value)) {
      setDraft(value);
      return;
    }
    // Everything before the last separator is finished names; the rest is
    // still being typed.
    const parts = value.split(SEPARATORS);
    const rest = parts.pop() ?? "";
    const next = withAdded(names, parts.join(","));
    if (next.length !== names.length) onChange(next);
    setDraft(next.length < max ? rest.trimStart() : "");
  };

  const edit = (index: number) => {
    const base = withAdded(names, draft);
    const name = names[index];
    onChange(base.filter((_, i) => i !== index));
    setDraft(name);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const remove = (index: number) => onChange(names.filter((_, i) => i !== index));

  const full = names.length >= max;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      {names.length > 0 && (
        <ul
          aria-label="Nomes indicados"
          style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: "0.4rem", justifyContent: centered ? "center" : "flex-start" }}
        >
          {names.map((name, i) => (
            <li
              key={`${i}-${name}`}
              style={{
                display: "inline-flex", alignItems: "center", maxWidth: "100%",
                borderRadius: "999px", background: tint(12), border: `1px solid ${tint(30)}`,
                color: colors.text, fontSize: "0.88rem", lineHeight: 1.3,
              }}
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => edit(i)}
                title="Editar"
                style={{ padding: "0.35rem 0.2rem 0.35rem 0.75rem", background: "none", border: "none", color: "inherit", cursor: disabled ? "default" : "pointer", textAlign: "left", overflowWrap: "anywhere", minWidth: 0 }}
              >
                {name}
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => remove(i)}
                aria-label={`Remover ${name}`}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "relative", width: 28, height: 28, flexShrink: 0, background: "none", border: "none", color: colors.muted, cursor: disabled ? "default" : "pointer", touchAction: "manipulation" }}
              >
                {/* Easy to tap without making the chip any bigger. */}
                <span aria-hidden="true" style={{ position: "absolute", inset: "-8px -6px" }} />
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <div style={{ position: "relative" }}>
          <input
            ref={inputRef}
            type="text"
            className={inputClassName}
            value={draft}
            maxLength={maxLength * Math.max(max - names.length, 1)}
            disabled={disabled}
            aria-label={label}
            placeholder={placeholder}
            enterKeyHint="enter"
            autoComplete="off"
            onChange={(e) => handleChange(e.target.value)}
            onBlur={() => commit(draft)}
            // A one-line field drops a pasted list's line breaks, so read
            // the clipboard here to keep one name per line apart.
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (!SEPARATORS.test(text)) return;
              e.preventDefault();
              handleChange(draft + text);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                // Inside a form, Enter would submit it.
                e.preventDefault();
                commit(draft);
              } else if (e.key === "Backspace" && draft === "" && names.length > 0) {
                e.preventDefault();
                edit(names.length - 1);
              }
            }}
            // paddingRight after inputStyle, which must not use the `padding`
            // shorthand (React warns when the two are mixed).
            style={{ width: "100%", boxSizing: "border-box", ...inputStyle, ...(draft.trim() ? { paddingRight: "2.75rem" } : {}) }}
          />
          {draft.trim() && (
            <button
              type="button"
              aria-label="Adicionar nome"
              // Before the field's blur, which would add the name too.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commit(draft)}
              style={{
                position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)",
                width: 32, height: 32, borderRadius: "50%", border: "none",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: tint(15), color: colors.accent, cursor: "pointer", touchAction: "manipulation",
              }}
            >
              <Plus size={16} />
            </button>
          )}
        </div>
      )}
      {max > 1 && (
        <p aria-live="polite" style={{ margin: 0, fontSize: "0.75rem", color: colors.muted, textAlign: centered ? "center" : "left" }}>
          {names.length > max
            ? `${names.length} nomes para ${max} ${max === 1 ? "lugar" : "lugares"}`
            : full ? `Todos os ${max} nomes indicados.` : `${names.length} de ${max} nomes · pode separar com vírgulas`}
        </p>
      )}
    </div>
  );
}
