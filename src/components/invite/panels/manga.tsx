import React from "react";
import type { InviteColors } from "@/lib/invitations";

/**
 * What the panels layout ("Otaku") is drawn with: ink frames cut at a slant,
 * speed lines, dotted tone and shout bursts. All our own drawing.
 */

/** Printed ink: the same in the dark, on the yellow and on the cover. */
export const INK = "#111111";
/** The one spot colour. */
export const spotColour = (c: InviteColors) => c.accent ?? "#FFD400";

/** The invitation's colours for the answer's scene: paper and spot colour on ink, in either theme. */
export const onInk = (c: InviteColors): InviteColors => ({ ...c, bg: INK, card: INK, primary: spotColour(c), secondary: "#FFFFFF", text: "#FFFFFF", muted: "#FFFFFF", onPrimary: INK, onFill: INK });

/** Small seeded "random", so the server and the browser draw the same. */
function dice(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function speedPath(rx: number, ry: number, lines: number): string {
  const d = dice(5);
  return Array.from({ length: lines }, (_, i) => {
    const a = ((i + d() * 0.8) / lines) * Math.PI * 2;
    const half = 0.005 + d() * 0.014;
    const k = 1 + d() * 0.5;
    const p = (ang: number, x: number, y: number) => `${(50 + Math.cos(ang) * x).toFixed(2)} ${(50 + Math.sin(ang) * y).toFixed(2)}`;
    return `M${p(a, rx * k, ry * k)}L${p(a - half, 110, 110)}L${p(a + half, 110, 110)}Z`;
  }).join("");
}
const SPEED = speedPath(36, 38, 96);

/** Lines rushing in from the edges to a clear middle. */
export function SpeedLines({ colour, className, style }: { colour: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg data-testid="speed-lines" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", ...style }}>
      <path d={SPEED} fill={colour} />
    </svg>
  );
}

/** Screentone: the dots manga is shaded with. */
export const tone = (colour: string, gap = 9): React.CSSProperties => ({
  backgroundImage: `radial-gradient(circle, ${colour} 1.6px, transparent 1.9px)`,
  backgroundSize: `${gap}px ${gap}px`,
});

export const burstPoints = (() => {
  const d = dice(3);
  const n = 18;
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 36 * (0.94 + d() * 0.12) : 48 * (0.84 + d() * 0.18);
    return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
})();

/** A shout: a jagged burst with something short in it. */
export function Burst({ fill, line, size, children, className, style }: { fill: string; line: string; size: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div data-testid="burst" className={className} style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", ...style }}>
      <svg aria-hidden="true" viewBox="0 0 100 100" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
        <polygon points={burstPoints} fill={fill} stroke={line} strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
      <span style={{ position: "relative" }}>{children}</span>
    </div>
  );
}

/** A frame of the page: an ink outline that follows a slanted cut. `shape` is a clip-path polygon. */
export function Panel({ shape, line, bg, width = 4, children, style, inner, className }: {
  shape: string; line: string; bg: string; width?: number; children?: React.ReactNode; style?: React.CSSProperties; inner?: React.CSSProperties; className?: string;
}) {
  return (
    <div className={className} style={{ boxSizing: "border-box", padding: width, background: line, clipPath: shape, ...style }}>
      <div style={{ position: "relative", boxSizing: "border-box", width: "100%", height: "100%", overflow: "hidden", backgroundColor: bg, clipPath: shape, ...inner }}>{children}</div>
    </div>
  );
}
