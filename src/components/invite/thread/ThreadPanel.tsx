"use client";
import React, { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { deepForWhite } from "@/lib/contrast";
import { TIED, THREAD_BOX } from "./thread";

/** The couple's line on a full page of the thread's own colour, the heart
 * drawing itself in white, in place of the drawn bride and groom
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
      <svg aria-hidden="true" viewBox={`0 0 ${THREAD_BOX.width} ${THREAD_BOX.height}`} fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" style={{ display: "block", width: "min(100vw, 560px)", height: "auto", overflow: "visible" }}>
        <path d="M-1200 150H0M320 150H1520" />
        <motion.path d={TIED} initial={false} animate={{ pathLength: drawn ? 1 : 0 }} transition={{ duration: reduce ? 0 : 2.2, ease: "easeInOut" }} />
      </svg>
      <p style={{ margin: 0, fontSize: "1.25rem", lineHeight: 1.45 }}>{subtitle || "Onde o amor se une para sempre"}</p>
    </section>
  );
}
