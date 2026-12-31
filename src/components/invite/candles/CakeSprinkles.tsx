"use client";
import React, { useMemo } from "react";
import type { InviteColors } from "@/lib/invitations";
import { makeParticles } from "../SpecialEffects";

/** The candles layout's confetti: cake sprinkles let go once, as the
 * invitation opens, down the margins and behind the content. Then the page is
 * still. Spread across the whole margin beside the text (its edge, on a phone). */
export default function CakeSprinkles({ c }: { c: InviteColors }) {
  const sprinkles = useMemo(() => makeParticles("confetti").slice(0, 26), []);
  const colours = [c.primary, c.secondary, c.accent ?? c.secondary];
  return (
    <div className="special-effects" data-testid="cake-sprinkles" aria-hidden="true" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: -1, overflow: "hidden" }}>
      {sprinkles.map((p) => (
        <div key={p.id} className="cake-sprinkle" style={{ position: "absolute", top: -24, [p.id % 2 ? "right" : "left"]: `max(${Math.round(p.x * 0.16) - 5}px, calc((50vw - 460px) * ${(p.x / 100).toFixed(2)}))`, width: 15, height: 6, borderRadius: 3, background: colours[p.id % 3], animationDuration: `${(p.duration * 0.6).toFixed(1)}s`, animationDelay: `${(p.delay * 0.5).toFixed(1)}s` }} />
      ))}
    </div>
  );
}
