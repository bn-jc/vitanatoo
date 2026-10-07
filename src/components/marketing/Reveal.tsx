"use client";
import React, { useEffect, useRef, useState } from "react";

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * - "static": as rendered on the server and on the first client render, so
 *   hydration matches and the content shows without JavaScript.
 * - "hidden": starts below the screen; waiting to scroll into view.
 * - "shown": scrolled into view; fades + slides up.
 */
type RevealState = "static" | "hidden" | "shown";

/**
 * Fades + slides content up the first time it scrolls into view. Only
 * content that starts below the screen is hidden (after mount, while it's
 * off-screen, so nothing visibly disappears); what's already on screen
 * just stays put.
 */
export default function Reveal({ children, delay = 0, className, style }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RevealState>("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setState("hidden");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const motion: React.CSSProperties =
    state === "hidden" ? { opacity: 0, transform: "translateY(28px)" }
    : state === "shown" ? {
      opacity: 1,
      transform: "translateY(0)",
      transition: `opacity 0.7s cubic-bezier(.4,0,.2,1) ${delay}s, transform 0.7s cubic-bezier(.4,0,.2,1) ${delay}s`,
    }
    : {};

  return (
    <div ref={ref} className={className} style={{ ...motion, ...style }}>
      {children}
    </div>
  );
}
