import React from 'react';

interface ToggleProps {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  /** What it switches, for screen readers (e.g. "Mostrar a galeria no convite"). */
  label?: string;
}

export default function Toggle({ enabled, onToggle, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={() => onToggle(!enabled)}
      style={{
        width: "48px",
        height: "24px",
        borderRadius: "999px",
        background: enabled ? "hsl(var(--p))" : "hsl(var(--border))",
        border: "none",
        position: "relative",
        cursor: "pointer",
        transition: "background 0.3s",
        padding: 0,
        // Long labels beside it must wrap, not squash the switch.
        flexShrink: 0
      }}
    >
      <div style={{
        position: "absolute",
        top: "3px",
        left: enabled ? "27px" : "3px",
        width: "18px",
        height: "18px",
        borderRadius: "50%",
        background: "white",
        boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
        transition: "left 0.3s cubic-bezier(0.4, 0, 0.2, 1)"
      }} />
    </button>
  );
}
