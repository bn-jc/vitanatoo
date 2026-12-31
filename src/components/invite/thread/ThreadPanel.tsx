"use client";
import React, { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { deepForWhite } from "@/lib/contrast";

/** Two loose threads that cross twice and go on as one. */
const STRANDS = [
  "M0 28C56 28 82 58 112 88S164 122 192 104S232 88 262 88",
  "M0 148C56 148 82 118 112 88S164 54 192 72S232 88 262 88",
];

/** Missangas: beads of one colour come in on each thread, and are strung together once it's one. */
const BLUSH = "#F9C3D0";
const NIGHT = "#2A0A14";
const BEADS: [number, number, string][] = [
  ...[-34, -20, -6, 8, 22].flatMap((x): [number, number, string][] => [[x, 28, "#FFFFFF"], [x, 148, BLUSH]]),
  ...Array.from({ length: 37 }, (_, i): [number, number, string] => [241 + i * 14, 88, ["#FFFFFF", NIGHT, BLUSH, NIGHT][i % 4]]),
];

/** The couple's line on a full page of the thread's own colour, two threads
 * becoming one in white, in place of the drawn bride and groom
 * (ScrollytellingCouple). */
export default function ThreadPanel({ title, subtitle, c, f }: { title?: string; subtitle?: string; c: InviteColors; f: InviteFonts }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const reduce = useReducedMotion();
  const drawn = reduce || seen;
  return (
    <section ref={ref} id="couple-intro" className="thread-panel" style={{ background: deepForWhite(c.primary), color: "#FFFFFF" }}>
      <h2 style={{ margin: 0, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(2.9rem, 14vw, 6rem)", fontWeight: 600, lineHeight: 1, letterSpacing: "-0.03em", textWrap: "balance", overflowWrap: "break-word", maxWidth: "10ch" }}>
        {title || "Dois Caminhos, Um Destino"}
      </h2>
      <svg aria-hidden="true" viewBox="0 0 320 176" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" style={{ display: "block", width: "min(100vw, 560px)", height: "auto", overflow: "visible" }}>
        <path d="M-1200 28H0M-1200 148H0" />
        {STRANDS.map((d) => <motion.path key={d} d={d} initial={false} animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0 : 1.5, ease: "easeInOut", opacity: { duration: 0.01 } }} />)}
        {/* On to the right edge, only once the two have met. */}
        <motion.path d="M262 88H1520" initial={false} animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.7, delay: drawn && !reduce ? 1.4 : 0, ease: "easeOut", opacity: { duration: 0.01, delay: drawn && !reduce ? 1.4 : 0 } }} />
        <motion.g data-testid="beads" stroke="none" initial={false} animate={{ opacity: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.5, delay: drawn && !reduce ? 1.9 : 0 }}>
          {BEADS.map(([x, y, colour]) => <g key={`${x} ${y}`}><ellipse cx={x} cy={y} rx="6" ry="8" fill={colour} /><ellipse cx={x - 1.8} cy={y - 3} rx="1.3" ry="2" fill={colour === NIGHT ? "#FFFFFF" : NIGHT} opacity="0.3" /></g>)}
        </motion.g>
      </svg>
      <p style={{ margin: 0, fontSize: "1.25rem", lineHeight: 1.45 }}>{subtitle || "Onde o amor se une para sempre"}</p>
    </section>
  );
}
