"use client";
import React, { useMemo } from "react";
import { useIsClient } from "@/hooks/useIsClient";
import RisingBalloons, { makeBalloons } from "./RisingBalloons";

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

/** `secondary` colours some of the balloons; petals and confetti use `color` only. */
export default function SpecialEffects({ type, color, secondary }: { type: SpecialEffect, color: string, secondary?: string }) {
  // Decorative and fixed-position: render in the browser only, as before.
  const isClient = useIsClient();
  const particles = useMemo(() => (type === 'petals' || type === 'confetti' ? makeParticles(type) : []), [type]);
  const balloons = useMemo(() => (type === 'balloons' ? makeBalloons(color, secondary || color, seededRandom(3)) : []), [type, color, secondary]);

  if (!isClient) return null;
  if (type === 'balloons') return <RisingBalloons balloons={balloons} />;
  if (particles.length === 0) return null;

  const renderParticle = (p: Particle) => {
    const commonStyle: React.CSSProperties = {
      position: "absolute",
      left: `${p.x}%`,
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
        animation: `fall-${type} ${p.duration}s linear infinite`,
      }} />
    );
  };

  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 5, overflow: "hidden" }}>
      {particles.map(p => renderParticle(p))}
      <style>{`
        @keyframes fall-petals {
          0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(110vh) translateX(50px) rotate(720deg); opacity: 0; }
        }
        @keyframes fall-confetti {
          0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) translateX(100px) rotate(1440deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
