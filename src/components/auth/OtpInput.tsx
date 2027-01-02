"use client";
import React, { useEffect, useRef } from "react";

/** The 6-digit reset code: one box per digit, with auto-advance, arrow keys and paste. */
export default function OtpInput({
  value,
  onChange,
  disabled,
  autoFocus = false,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  /** Ready to type into on arriving, and again after a code that didn't work. */
  autoFocus?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (autoFocus && !disabled) refs.current[0]?.focus();
  }, [autoFocus, disabled]);

  const digits = value.padEnd(6, "").split("").slice(0, 6);

  const update = (index: number, char: string) => {
    const next = digits.slice();
    next[index] = char;
    onChange(next.join("").replace(/\D/g, "").slice(0, 6));
    if (char && index < 5) refs.current[index + 1]?.focus();
  };

  const handleKey = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        update(index, "");
      } else if (index > 0) {
        refs.current[index - 1]?.focus();
        update(index - 1, "");
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      refs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(pasted);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div role="group" aria-label="Código de 6 dígitos" style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={el => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Dígito ${i + 1} de 6`}
          // The phone fills the whole code into the first box.
          maxLength={i === 0 ? 6 : 1}
          className="otp-digit"
          disabled={disabled}
          value={digits[i] || ""}
          onChange={e => {
            const typed = e.target.value.replace(/\D/g, "");
            if (typed.length < 6) return update(i, typed.slice(-1));
            onChange(typed);
            refs.current[5]?.focus();
          }}
          onKeyDown={e => handleKey(i, e)}
          onPaste={handlePaste}
          onFocus={e => e.target.select()}
          style={{
            // Up to 3rem, less where six don't fit (narrow phones).
            flex: "0 1 3rem",
            minWidth: 0,
            padding: 0,
            height: "3.5rem",
            textAlign: "center",
            fontSize: "1.5rem",
            fontWeight: 700,
            fontFamily: "monospace",
            border: `2px solid ${digits[i] ? "hsl(var(--p))" : "hsl(var(--border))"}`,
            borderRadius: "10px",
            background: digits[i] ? "hsl(var(--p) / 0.07)" : "hsl(var(--card))",
            color: "hsl(var(--fg))",
            transition: "border-color 0.15s, background 0.15s",
            cursor: disabled ? "not-allowed" : "text",
          }}
        />
      ))}
    </div>
  );
}
