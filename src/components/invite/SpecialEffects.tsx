"use client";
import React, { useEffect, useState } from "react";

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

export default function SpecialEffects({ type, color }: { type: 'petals' | 'confetti' | 'none', color: string }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (type === 'none') {
      setParticles([]);
      return;
    }

    const counts = { petals: 15, confetti: 40 };
    const count = counts[type] || 20;

    const newParticles: Particle[] = Array.from({ length: count }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10,
      size: type === 'petals' ? Math.random() * 15 + 10 : Math.random() * 8 + 4,
      rotation: Math.random() * 360,
      speedX: (Math.random() - 0.5) * 0.3,
      speedY: Math.random() * 0.5 + 0.2,
      opacity: Math.random() * 0.5 + 0.3,
      delay: Math.random() * 10,
      duration: 10 + Math.random() * 10
    }));

    setParticles(newParticles);
  }, [type]);

  if (!isMounted || type === 'none' || particles.length === 0) return null;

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
