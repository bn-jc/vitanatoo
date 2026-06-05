"use client";
import React from "react";
import { Clock } from "lucide-react";
import SectionTitle from "./SectionTitle";
import { type Invitation } from "@/lib/invitations";

interface ProgramSectionProps {
  inv: Invitation;
  c: any;
  f: any;
  renderScrollButton: (id: string, label?: string) => React.ReactNode;
}

export default function ProgramSection({ inv, c, f, renderScrollButton }: ProgramSectionProps) {
  if (!inv.showProgram || !inv.programItems?.length) return null;

  const alignment = inv.programAlignment || "center";
  const alignItems =
    alignment === "left" ? "flex-start" : alignment === "right" ? "flex-end" : "center";
  const justifyContent =
    alignment === "left" ? "flex-start" : alignment === "right" ? "flex-end" : "center";

  return (
    <section
      id="program"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        maxWidth: 800,
        padding: "4rem 1.5rem",
        boxSizing: "border-box",
      }}
    >
      {inv.programTitle && inv.programTitle.trim() !== "" && (
        <SectionTitle title={inv.programTitle} colors={c} fonts={f} />
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: "3rem", textAlign: alignment as any, alignItems, width: "100%" }}>
        {inv.programItems?.map((item) => (
          <div key={item.id} style={{ display: "flex", flexDirection: "column", alignItems, gap: "0.25rem" }}>
            {item.location && (
              <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.primary, fontWeight: 700, marginBottom: "0.2rem" }}>
                {item.location}
              </div>
            )}
            <h3 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.6rem", fontWeight: 600, color: c.text, margin: 0, lineHeight: 1.2 }}>
              {item.title}
            </h3>
            <div style={{ fontSize: "0.95rem", fontWeight: 500, color: c.muted, marginBottom: "0.75rem", display: "flex", alignItems: "center", justifyContent, gap: "0.4rem", marginTop: "0.2rem" }}>
              <Clock size={14} style={{ opacity: 0.8 }} />
              <span>{item.time}</span>
            </div>
            {(item.map || item.location) && (
              <a
                href={item.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.8rem",
                  color: c.primary, textDecoration: "none", fontWeight: 700, padding: "0.35rem 0.9rem",
                  borderRadius: "999px", background: `${c.primary}10`, border: `1px solid ${c.primary}20`,
                  cursor: "pointer", transition: "all 0.2s",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = `${c.primary}20`; e.currentTarget.style.borderColor = c.primary; }}
                onMouseLeave={e => { e.currentTarget.style.background = `${c.primary}10`; e.currentTarget.style.borderColor = `${c.primary}20`; }}
              >
                <span>Ver no Mapa</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </a>
            )}
          </div>
        ))}
      </div>
      {renderScrollButton("program", "Ver Galeria")}
    </section>
  );
}
