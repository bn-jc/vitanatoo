import React from "react";

/** What the vinyl layout ("Disco de Ouro") is drawn with: records, gold ones and black ones. */

export const INK = "#14110C";
export const GOLD = "#E2B13C";

const GROOVES: Record<"gold" | "black", string> = {
  gold: "conic-gradient(from 20deg, rgba(255,255,255,0) 0 8%, rgba(255,250,220,0.75) 13%, rgba(255,255,255,0) 19% 50%, rgba(255,250,220,0.6) 62%, rgba(255,255,255,0) 69%), repeating-radial-gradient(circle, #E2B13C 0 2px, #C08E22 2px 4px)",
  black: "conic-gradient(from 20deg, rgba(255,255,255,0) 0 8%, rgba(255,255,255,0.3) 13%, rgba(255,255,255,0) 19% 50%, rgba(255,255,255,0.22) 62%, rgba(255,255,255,0) 69%), repeating-radial-gradient(circle, #2E2A22 0 2px, #0C0A07 2px 4px)",
};

/** A record. What's in it goes on its label, `label` of its width (0 for none);
 * `hole` is off where it would land on somebody's face. */
export function Disc({ tone = "gold", label = 0.42, labelColour, hole = true, className, style, children }: { tone?: "gold" | "black"; label?: number; labelColour?: string; hole?: boolean; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  return (
    <div data-testid="disc" className={className} style={{ position: "relative", aspectRatio: "1", borderRadius: "50%", background: GROOVES[tone], boxShadow: `inset 0 0 0 3px ${tone === "gold" ? "#A97A17" : "#000"}${tone === "gold" ? "" : ", 0 0 0 1.5px #7D7564"}`, ...style }}>
      {label > 0 && (
        <div style={{ position: "absolute", inset: `${50 - label * 50}%`, borderRadius: "50%", overflow: "hidden", background: labelColour ?? INK, boxShadow: `0 0 0 3px ${tone === "gold" ? "#A97A17" : GOLD}`, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
      )}
      {hole && <span aria-hidden="true" style={{ position: "absolute", inset: "48.7%", borderRadius: "50%", background: INK }} />}
    </div>
  );
}
