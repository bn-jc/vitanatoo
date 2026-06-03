"use client";
import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

interface ScrollytellingCoupleProps {
  colors: {
    primary: string;
    secondary: string;
    bg: string;
    card: string;
    text: string;
    muted: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
  title?: string;
  subtitle?: string;
}

export default function ScrollytellingCouple({ colors, fonts, title, subtitle }: ScrollytellingCoupleProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Track scroll progress when container enters screen to when it exits
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  // Calculate transitions:
  // Bride moves from left (-130px) to center (-12px)
  // Groom moves from right (+130px) to center (+12px)
  const brideX = useTransform(scrollYProgress, [0.15, 0.45], ["-130px", "-12px"]);
  const groomX = useTransform(scrollYProgress, [0.15, 0.45], ["130px", "12px"]);

  // Opacity transitions
  const brideOpacity = useTransform(scrollYProgress, [0.1, 0.25, 0.65, 0.8], [0, 1, 1, 0]);
  const groomOpacity = useTransform(scrollYProgress, [0.1, 0.25, 0.65, 0.8], [0, 1, 1, 0]);

  // Heart scaling and opacity (pulsing & scaling up when they meet)
  const heartScale = useTransform(scrollYProgress, [0.42, 0.48, 0.58, 0.68], [0, 1.25, 1, 0]);
  const heartOpacity = useTransform(scrollYProgress, [0.42, 0.45, 0.62, 0.68], [0, 1, 1, 0]);

  // Background glow effect
  const glowScale = useTransform(scrollYProgress, [0.35, 0.5, 0.65], [0.6, 1.2, 0.6]);
  const glowOpacity = useTransform(scrollYProgress, [0.35, 0.48, 0.65], [0.1, 0.4, 0.1]);

  return (
    <section
      ref={containerRef}
      id="couple-intro"
      className="snap-section"
      style={{
        height: "100vh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        position: "relative",
        overflow: "hidden",
        background: "transparent",
        padding: "2rem 1.5rem",
        boxSizing: "border-box",
      }}
    >
      {/* Background Radial Glow */}
      <motion.div
        style={{
          position: "absolute",
          width: "350px",
          height: "350px",
          borderRadius: "50%",
          background: `radial-gradient(circle, ${colors.primary}30, transparent 70%)`,
          pointerEvents: "none",
          scale: glowScale,
          opacity: glowOpacity,
          zIndex: 0,
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "2.5rem",
          zIndex: 1,
          width: "100%",
          maxWidth: "480px",
        }}
      >
        {/* Animated Headline */}
        <motion.div
          style={{
            textAlign: "center",
            opacity: useTransform(scrollYProgress, [0.15, 0.3, 0.65, 0.75], [0, 1, 1, 0]),
            y: useTransform(scrollYProgress, [0.15, 0.3], [15, 0]),
          }}
        >
          <h2
            style={{
              fontFamily: `'${fonts.heading}', serif`,
              fontSize: "clamp(1.5rem, 5vw, 2.2rem)",
              color: colors.primary,
              margin: "0 0 0.5rem 0",
              fontWeight: 600,
            }}
          >
            {title || "Dois Caminhos, Um Destino"}
          </h2>
          <p
            style={{
              fontFamily: `'${fonts.body}', sans-serif`,
              fontSize: "clamp(0.85rem, 2.5vw, 1rem)",
              color: colors.muted,
              margin: 0,
              fontStyle: "italic",
            }}
          >
            {subtitle || "Onde o amor se une para sempre"}
          </p>
        </motion.div>

        {/* Animation Area */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "220px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          {/* BRIDE SVG (slides in from the left) */}
          <motion.div
            style={{
              position: "absolute",
              x: brideX,
              opacity: brideOpacity,
              willChange: "transform",
            }}
          >
            <svg
              width="110"
              height="165"
              viewBox="0 0 100 150"
              fill="none"
              stroke={colors.primary}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Veil */}
              <path
                d="M45,30 C30,30 25,60 20,110 C18,125 15,135 25,135 C35,135 38,120 40,110"
                opacity="0.5"
                strokeDasharray="3 3"
              />
              {/* Head / Bun */}
              <circle cx="48" cy="22" r="10" />
              <path d="M42,16 C38,18 38,26 42,28" />
              <path d="M38,22 C35,20 35,24 38,22 Z" fill={colors.primary} />
              {/* Neck & Shoulder */}
              <path d="M48,32 C48,40 45,44 52,48 C58,51 60,55 58,62" />
              {/* Dress Body */}
              <path d="M52,48 C50,60 48,75 42,90 C36,105 28,120 22,135 C45,140 70,140 85,135 C78,110 65,80 58,62 Z" />
              {/* Waist details (belt/sash) */}
              <path d="M49,65 C55,67 59,65 61,62" />
            </svg>
          </motion.div>

          {/* CENTRAL HEART (fades and scales up in the middle) */}
          <motion.div
            style={{
              position: "absolute",
              scale: heartScale,
              opacity: heartOpacity,
              zIndex: 2,
              willChange: "transform",
            }}
          >
            <svg
              width="50"
              height="50"
              viewBox="0 0 24 24"
              fill={colors.primary}
              stroke={colors.primary}
              strokeWidth="1.5"
              style={{
                filter: `drop-shadow(0 0 8px ${colors.primary}60)`,
              }}
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </motion.div>

          {/* GROOM SVG (slides in from the right) */}
          <motion.div
            style={{
              position: "absolute",
              x: groomX,
              opacity: groomOpacity,
              willChange: "transform",
            }}
          >
            <svg
              width="110"
              height="165"
              viewBox="0 0 100 150"
              fill="none"
              stroke={colors.primary}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Head / Hair */}
              <circle cx="52" cy="22" r="10" />
              <path d="M58,16 C62,18 62,26 58,28" />
              {/* Suit Jacket Outline */}
              <path d="M52,32 C52,40 55,44 48,48 C42,51 38,55 35,65 C32,75 25,110 20,135 C35,138 55,138 75,135 C72,110 68,75 65,65 C62,55 60,48 55,48" />
              {/* Lapels / Tuxedo collar */}
              <path d="M48,48 L43,62 L48,70 L53,62 Z" fill={`${colors.primary}12`} />
              <path d="M48,48 L53,48" />
              {/* Bow Tie */}
              <path d="M45,44 L51,48 L45,52 Z" fill={colors.primary} />
              <path d="M51,44 L45,48 L51,52 Z" fill={colors.primary} />
              <circle cx="48" cy="48" r="2" fill={colors.primary} />
            </svg>
          </motion.div>
        </div>

        {/* Scroll Instruction */}
        <motion.div
          style={{
            opacity: useTransform(scrollYProgress, [0.45, 0.55, 0.65], [0.8, 0.8, 0]),
            textAlign: "center",
          }}
        >
          <p
            style={{
              fontFamily: `'${fonts.body}', sans-serif`,
              fontSize: "0.75rem",
              textTransform: "uppercase",
              letterSpacing: "0.15em",
              color: colors.muted,
              fontWeight: 600,
              margin: 0,
            }}
          >
            Continue a rolar
          </p>
        </motion.div>
      </div>
    </section>
  );
}
