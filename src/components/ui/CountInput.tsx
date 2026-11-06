"use client";
import React, { useState } from "react";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "min" | "max"> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** What an empty field becomes once the owner leaves it (default: the last valid number). */
  fallback?: number;
};

/**
 * A whole-number field that can be emptied while typing. Snapping an empty
 * field straight back to 1 meant typing "2" over the "1" gave "12"; here the
 * text is the owner's until they leave the field: a valid number goes up as
 * they type, and an empty or out-of-range one settles (to `fallback`, or the
 * nearest bound) on blur.
 */
export default function CountInput({ value, onChange, min = 1, max, fallback, onBlur, ...rest }: Props) {
  const [text, setText] = useState(String(value));
  // Follow outside changes (another guest opened, a reset): when the value
  // changes to something the text doesn't already say, show the new value.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (text === "" || Number(text) !== value) setText(String(value));
  }

  const inRange = (n: number) => n >= min && (max === undefined || n <= max);

  return (
    <input
      {...rest}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={text}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const n = Number(t);
        if (t !== "" && Number.isInteger(n) && inRange(n)) onChange(n);
      }}
      onBlur={(e) => {
        const n = Number(text);
        let settled: number;
        if (text === "" || !Number.isInteger(n)) settled = fallback ?? value;
        else settled = max === undefined ? Math.max(n, min) : Math.min(Math.max(n, min), max);
        if (settled !== value) onChange(settled);
        setText(String(settled));
        onBlur?.(e);
      }}
    />
  );
}
