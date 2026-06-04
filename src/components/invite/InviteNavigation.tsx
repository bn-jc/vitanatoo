"use client";
import React from "react";
import { Heart, History, Calendar, Image as ImgIcon, Check, Sun, Moon } from "lucide-react";

interface InviteNavigationProps {
  shouldBlock: boolean;
  isOpened: boolean;
  c: any;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
}

export default function InviteNavigation({
  shouldBlock,
  isOpened,
  c,
  theme,
  setTheme
}: InviteNavigationProps) {
  if (shouldBlock || !isOpened) return null;

  return (
    <>
      <nav className="nav-slide-up invite-nav" style={{ animationDelay: "1s" }}>
        <div
          className="invite-nav-inner"
          style={{
            border: `1.5px solid ${c.primary}30`,
            background: theme === "dark" ? "rgba(18, 18, 18, 0.85)" : "rgba(255, 255, 255, 0.85)",
            backdropFilter: "blur(16px)"
          }}
        >
          {[
            { id: "home", icon: <Heart size={18} />, label: "Início", target: () => window.scrollTo({ top: 0, behavior: "smooth" }) },
            { id: "story-nav", icon: <History size={18} />, label: "Casal", target: () => document.getElementById("story")?.scrollIntoView({ behavior: "smooth" }) },
            { id: "event-nav", icon: <Calendar size={18} />, label: "Evento", target: () => document.getElementById("program")?.scrollIntoView({ behavior: "smooth" }) },
            { id: "gal-nav", icon: <ImgIcon size={18} />, label: "Galeria", target: () => document.getElementById("gallery")?.scrollIntoView({ behavior: "smooth" }) },
            { id: "rsvp-nav", icon: <Check size={18} />, label: "RSVP", target: () => document.getElementById("rsvp")?.scrollIntoView({ behavior: "smooth" }) }
          ].map(item => (
            <button
              key={item.id}
              onClick={item.target}
              className="invite-nav-btn"
              style={{ color: c.text }}
              onMouseEnter={e => e.currentTarget.style.background = theme === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)"}
              onMouseLeave={e => e.currentTarget.style.background = "none"}
            >
              <span style={{ color: c.primary, display: "inline-flex" }}>{item.icon}</span>
              <span className="invite-nav-label" style={{ color: c.text, opacity: 0.9 }}>{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="invite-theme-toggle" style={{ display: isOpened ? "flex" : "none" }}>
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          style={{
            width: "3rem",
            height: "3rem",
            borderRadius: "50%",
            background: c.card,
            color: c.primary,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `1px solid ${c.primary}40`,
            cursor: "pointer",
            boxShadow: `0 10px 30px rgba(0,0,0,0.1)`
          }}
        >
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>
    </>
  );
}
