"use client";
import React, { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/**
 * The thread layout's one drawing (src/lib/layouts.ts "thread"): a line that
 * comes in from the left, loops into a heart and leaves on the right. Loose
 * and tied have the same segments, so one can be drawn into the other.
 */
export const THREAD_BOX = { width: 320, height: 176 };
export const TIED = "M0 150C60 150 118 166 160 140C200 115 236 96 236 62C236 36 214 22 194 22C176 22 164 36 160 54C156 36 144 22 126 22C106 22 84 36 84 62C84 96 120 115 160 140C202 166 260 150 320 150";
export const LOOSE = "M0 150C80 150 128 176 172 150C214 124 292 112 282 70C276 44 240 50 214 66C194 78 178 84 160 84C140 84 120 70 96 56C70 42 42 50 42 78C42 116 108 124 148 150C192 176 250 150 320 150";
/** Only the heart, closed, to fill. */
const HEART = "M160 140C200 115 236 96 236 62C236 36 214 22 194 22C176 22 164 36 160 54C156 36 144 22 126 22C106 22 84 36 84 62C84 96 120 115 160 140Z";

/** The thread, drawn once. `ends`: it runs on past both sides of its box, to the edges of the screen. */
export function TiedThread({ color, strokeWidth = 3, ends = false, filled = false, tying, loose = false, style }: {
  color: string;
  strokeWidth?: number;
  ends?: boolean;
  filled?: boolean;
  /** Set where the guest ties it: loose until true, then pulled into the heart. */
  tying?: boolean;
  /** Without `tying`: drawn loose. */
  loose?: boolean;
  style?: React.CSSProperties;
}) {
  const reduce = useReducedMotion();
  const pull = { duration: reduce ? 0 : 0.95, ease: [0.65, 0, 0.2, 1] as const };
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${THREAD_BOX.width} ${THREAD_BOX.height}`} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" style={{ display: "block", overflow: "visible", width: "100%", height: "auto", ...style }}>
      {ends && <path d="M-1200 150H0M320 150H1520" />}
      {(filled || tying !== undefined) && (
        <motion.path d={HEART} fill={color} stroke="none" initial={false} animate={{ opacity: filled || tying ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.4, delay: tying && !reduce ? 0.75 : 0 }} />
      )}
      {tying === undefined
        ? <path d={loose ? LOOSE : TIED} />
        : <motion.path initial={false} animate={{ d: tying ? TIED : LOOSE }} d={LOOSE} transition={pull} />}
    </svg>
  );
}

/** The thread as a line under a title, pulled nearly straight. */
export function ThreadRule({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" width="150" height="16" viewBox="0 0 150 16" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" style={{ display: "block", margin: "0.7rem auto 0" }}>
      <path d="M2 9C24 2 40 3 58 8S94 15 112 9 138 4 148 7" />
    </svg>
  );
}

/** The thread leading from one section to the next, drawn as it comes into view. */
export function ThreadLink({ color }: { color: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const reduce = useReducedMotion();
  return (
    <svg ref={ref} data-testid="thread-link" aria-hidden="true" width="60" height="132" viewBox="0 0 60 132" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" style={{ display: "block", margin: "2rem auto -1rem" }}>
      <motion.path d="M30 2C2 30 6 52 30 62C56 73 54 94 40 97C26 100 22 84 34 80C52 75 40 112 30 130" initial={false} animate={{ pathLength: reduce || seen ? 1 : 0, opacity: reduce || seen ? 1 : 0 }} transition={{ pathLength: { duration: reduce ? 0 : 1.4, ease: "easeInOut" }, opacity: { duration: 0.1 } }} />
    </svg>
  );
}

/** Letters across a line at this many hundredths of the screen's width: large for short names, always inside it. */
export function fitName(text: string, { room = 84, letter = 0.56, max = 24 }: { room?: number; letter?: number; max?: number } = {}): number {
  const longest = Math.max(1, ...text.split(/\s+/).map((word) => word.length));
  return Math.round(Math.min(max, room / (longest * letter)) * 10) / 10;
}
