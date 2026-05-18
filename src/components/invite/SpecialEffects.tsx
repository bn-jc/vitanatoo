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

export default function SpecialEffects({ type, color }: { type: 'petals' | 'confetti' | 'hearts' | 'stars' | 'bubbles' | 'none', color: string }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (type === 'none') {
      setParticles([]);
      return;
    }

    const counts = { petals: 15, confetti: 40, hearts: 12, stars: 20, bubbles: 20 };
    const count = counts[type as keyof typeof counts] || 20;

    const newParticles: Particle[] = Array.from({ length: count }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10,
      size: type === 'petals' ? Math.random() * 15 + 10 : 
            type === 'hearts' ? Math.random() * 20 + 10 :
            type === 'stars' ? Math.random() * 12 + 8 :
            type === 'bubbles' ? Math.random() * 30 + 10 :
            Math.random() * 8 + 4,
      rotation: Math.random() * 360,
      speedX: (Math.random() - 0.5) * 0.3,
      speedY: type === 'bubbles' ? (Math.random() * -0.2 - 0.1) : (Math.random() * 0.5 + 0.2),
      opacity: type === 'bubbles' ? 0.3 : (Math.random() * 0.5 + 0.3),
      delay: Math.random() * 10,
      duration: type === 'bubbles' ? (15 + Math.random() * 10) : (10 + Math.random() * 10)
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

    if (type === 'hearts') {
      return (
        <div key={p.id} style={{ 
          ...commonStyle, 
          top: "-30px",
          color: color, 
          fontSize: p.size,
          animation: `fall-hearts ${p.duration}s linear infinite`
        }}>❤</div>
      );
    }

    if (type === 'stars') {
      return (
        <div key={p.id} style={{ 
          ...commonStyle, 
          top: "-30px",
          color: "#FFD700", 
          fontSize: p.size,
          textShadow: `0 0 10px #FFD700`,
          animation: `fall-stars ${p.duration}s linear infinite`
        }}>✦</div>
      );
    }

    if (type === 'bubbles') {
      return (
        <div key={p.id} style={{ 
          ...commonStyle, 
          bottom: "-50px",
          width: p.size,
          height: p.size,
          borderRadius: "50%",
          border: `1px solid ${color}40`,
          background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.4), transparent)`,
          animation: `float-bubbles ${p.duration}s linear infinite`
        }} />
      );
    }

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
        @keyframes fall-hearts {
          0% { transform: translateY(-10vh) scale(0.5) rotate(0deg); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translateY(110vh) scale(1.2) rotate(45deg); opacity: 0; }
        }
        @keyframes fall-stars {
          0% { transform: translateY(-10vh) scale(0.5) rotate(0deg); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translateY(110vh) scale(1.5) rotate(360deg); opacity: 0; }
        }
        @keyframes float-bubbles {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          20% { opacity: 0.3; }
          100% { transform: translateY(-120vh) translateX(50px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
