"use client";
import React, { useMemo } from "react";
import { useIsClient } from "@/hooks/useIsClient";
/** "balloons" is drawn by RisingBalloons (behind the content, let go on opening); this draws petals and confetti. */
export type SpecialEffect = "petals" | "confetti" | "balloons" | "none";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  rotation: number;
  speedX: number;
  speedY: number;
  opacity: number;
  delay: number;
  duration: number;
}

const PARTICLE_COUNTS = { petals: 15, confetti: 40 };

/** Small seeded PRNG (mulberry32): varied particles, but pure, so they can
 * be computed during render rather than in a mount effect. */
function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Alternate sides: spread over a wide screen's margin, hugging the edge on a phone. */
export function edgePosition(p: Pick<Particle, "id" | "x" | "size">): React.CSSProperties {
  const offset = `max(${Math.round(p.size * -0.3)}px, min(${Math.round(p.x * 0.4)}vw, calc(50vw - ${COLUMN + 30}px)))`;
  return p.id % 2 ? { right: offset } : { left: offset };
}

function makeParticles(type: 'petals' | 'confetti'): Particle[] {
  const random = seededRandom(type === 'petals' ? 1 : 2);
  const count = PARTICLE_COUNTS[type] || 20;
  return Array.from({ length: count }).map((_, i) => ({
    id: i,
    x: random() * 100,
    y: -10,
    size: type === 'petals' ? random() * 15 + 10 : random() * 8 + 4,
    rotation: random() * 360,
    speedX: (random() - 0.5) * 0.3,
    speedY: random() * 0.5 + 0.2,
    opacity: random() * 0.5 + 0.3,
    delay: random() * 10,
    duration: 10 + random() * 10
  }));
}

/** Half the page's text column plus the widest particle: past it is margin. */
const COLUMN = 430;

/**
 * `edges`: kept to the sides of the page and behind its content, so nothing
 * falls across the text (templates with a `setup`; the older ones fall across
 * the whole page, as they always have).
 */
export default function SpecialEffects({ type, color, edges = false }: { type: SpecialEffect, color: string, edges?: boolean }) {
  // Decorative and fixed-position: render in the browser only, as before.
  const isClient = useIsClient();
  const particles = useMemo(() => (type === 'petals' || type === 'confetti' ? makeParticles(type) : []), [type]);

  if (!isClient || particles.length === 0) return null;

  const renderParticle = (p: Particle) => {
    const commonStyle: React.CSSProperties = {
      position: "absolute",
      ...(edges ? edgePosition(p) : { left: `${p.x}%` }),
      opacity: p.opacity,
      animationDelay: `${p.delay}s`,
    };

    return (
      <div key={p.id} style={{
        ...commonStyle,
        top: "-20px",
        width: p.size,
        height: p.size * (type === 'petals' ? 1.2 : 1),
        background: type === 'petals' ? `radial-gradient(circle at 30% 30%, ${color}, transparent)` : color,
        borderRadius: type === 'petals' ? "50% 0 50% 50%" : "2px",
        transform: `rotate(${p.rotation}deg)`,
        animation: `${edges ? "fall-edge" : `fall-${type}`} ${p.duration}s linear infinite`,
      }} />
    );
  };

  return (
    <div className={edges ? "special-effects-edges" : undefined} aria-hidden="true" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: edges ? -1 : 5, overflow: "hidden" }}>
      {particles.map(p => renderParticle(p))}
      <style>{`
        @keyframes fall-petals {
          0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(110vh) translateX(50px) rotate(720deg); opacity: 0; }
        }
        @keyframes fall-edge {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          50% { transform: translateY(50vh) translateX(6px) rotate(360deg); }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) { .special-effects-edges { display: none; } }
        @keyframes fall-confetti {
          0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) translateX(100px) rotate(1440deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
