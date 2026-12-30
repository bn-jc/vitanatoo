"use client";
import React from "react";
import { Tag } from "lucide-react";

/** Small label showing which group a guest belongs to, next to their name. */
export default function GuestGroupChip({ name }: { name: string }) {
  return (
    <span
      title={`Grupo: ${name}`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.25rem",
        maxWidth: "100%",
        padding: "0.15rem 0.5rem",
        borderRadius: "999px",
        border: "1px solid hsl(var(--border))",
        background: "hsl(var(--card2))",
        color: "hsl(var(--fg2))",
        fontSize: "0.75rem",
        fontWeight: 600,
        overflowWrap: "anywhere",
      }}
    >
      <Tag size={10} style={{ flexShrink: 0 }} />
      {name}
    </span>
  );
}
