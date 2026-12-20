"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FAQItem {
  q: string;
  a: string;
}

export default function FAQSection({ faqs }: { faqs: FAQItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: 720, margin: "0 auto" }}>
      {faqs.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div
            key={i}
            style={{
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "1.25rem",
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              aria-expanded={isOpen}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                padding: "1.25rem 1.5rem",
                background: "none",
                border: "none",
                cursor: "pointer",
                textAlign: "left",
                fontSize: "1rem",
                fontWeight: 700,
                color: "hsl(var(--fg))",
                fontFamily: "inherit",
              }}
            >
              {item.q}
              <ChevronDown
                size={18}
                style={{
                  flexShrink: 0,
                  color: "hsl(var(--fg2))",
                  transition: "transform 0.2s ease",
                  transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                }}
              />
            </button>
            {isOpen && (
              <div style={{ padding: "0 1.5rem 1.5rem", maxWidth: "calc(68ch + 3rem)", fontSize: "1rem", lineHeight: 1.7, color: "hsl(var(--fg2))" }}>
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
