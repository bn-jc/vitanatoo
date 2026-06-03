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
  onScrollNext?: () => void;
}

export default function ScrollytellingCouple({ colors, fonts, title, subtitle, onScrollNext }: ScrollytellingCoupleProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Track scroll progress when container enters screen to when it exits
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  // Slide & opacity transformations for BRIDE (Left side)
  const brideX = useTransform(scrollYProgress, [0.08, 0.45, 0.58, 0.68], ["-120%", "0%", "0%", "-120%"]);
  const brideOpacity = useTransform(scrollYProgress, [0.08, 0.22, 0.58, 0.68], [0, 1, 1, 0]);

  // Slide & opacity transformations for GROOM (Right side)
  const groomX = useTransform(scrollYProgress, [0.08, 0.45, 0.58, 0.68], ["120%", "0%", "0%", "120%"]);
  const groomOpacity = useTransform(scrollYProgress, [0.08, 0.22, 0.58, 0.68], [0, 1, 1, 0]);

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
              left: "5%",
              x: brideX,
              opacity: brideOpacity,
            }}
          >
            {/* Bride Avatar/SVG */}
            <svg width="100" height="150" viewBox="0 0 100 150" fill="none" stroke={colors.primary} strokeWidth="1.5">
              {/* Hair/Head Silhouette */}
              <path d="M50,15 C42,15 36,22 36,30 C36,36 40,40 42,42 C38,48 33,55 30,65 C25,80 18,115 15,135 C35,138 65,138 85,135 C82,115 75,80 70,65 C67,55 62,48 58,42 C60,40 64,36 64,30 C64,22 58,15 50,15 Z" fill={`${colors.primary}08`} />
              <circle cx="50" cy="30" r="10" />
              <path d="M42,26 C38,28 38,36 42,38" />
              <path d="M58,26 C62,28 62,36 58,38" />
              {/* Dress neckline */}
              <path d="M42,45 C45,50 55,50 58,45" />
              {/* Tiara/Crown details */}
              <path d="M46,20 L50,16 L54,20" />
            </svg>
          </motion.div>

          {/* MEETING HEART (Pulsating and scaling at center) */}
          <motion.div
            style={{
              scale: heartScale,
              opacity: heartOpacity,
            }}
          >
            <svg width="50" height="50" viewBox="0 0 24 24" fill={colors.primary} stroke={colors.primary} strokeWidth="2">
              <path d="M12,21.35 L10.55,20.03 C5.4,15.36 2,12.27 2,8.5 C2,5.41 4.42,3 7.5,3 C9.24,3 10.91,3.81 12,5.08 C13.09,3.81 14.76,3 16.5,3 C19.58,3 22,5.41 22,8.5 C22,12.27 18.6,15.36 13.45,20.04 L12,21.35 Z" />
            </svg>
          </motion.div>

          {/* GROOM SVG (slides in from the right) */}
          <motion.div
            style={{
              position: "absolute",
              right: "5%",
              x: groomX,
              opacity: groomOpacity,
            }}
          >
            {/* Groom Avatar/SVG */}
            <svg width="100" height="150" viewBox="0 0 100 150" fill="none" stroke={colors.primary} strokeWidth="1.5">
              {/* Head Silhouette */}
              <path d="M48,16 C42,18 42,26 48,28 M52,28 M48,32 C48,40 51,44 48,48 M52,32 C52,40 55,44 52,48" />
              <circle cx="48" cy="22" r="10" />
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
          <button
            onClick={onScrollNext}
            style={{
              background: "none",
              border: "none",
              cursor: onScrollNext ? "pointer" : "default",
              color: colors.muted,
              fontFamily: `'${fonts.body}', sans-serif`,
              fontSize: "0.75rem",
              textTransform: "uppercase",
              letterSpacing: "0.15em",
              fontWeight: 600,
              margin: 0,
              padding: "0.5rem 1rem",
              display: "inline-flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "0.25rem",
              transition: "opacity 0.2s"
            }}
            onMouseEnter={e => {
              if (onScrollNext) e.currentTarget.style.opacity = "1";
            }}
            onMouseLeave={e => {
              if (onScrollNext) e.currentTarget.style.opacity = "0.8";
            }}
          >
            <span>Continue a rolar</span>
            <svg 
              width="14" 
              height="14" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              style={{ marginTop: "0.25rem", color: colors.primary, animation: "float 2s infinite" }}
            >
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
