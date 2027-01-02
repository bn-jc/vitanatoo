"use client";
import React, { useEffect, useRef, useState } from "react";
import { Heart, History, Calendar, Image as ImgIcon, Check, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface NavItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  sectionId: string;
}

import { type InviteColors } from "@/lib/invitations";
import { scrollBehaviour } from "@/lib/scroll-behaviour";
import { trackInviteFeature, type InviteTrackingContext } from "@/lib/posthog-client";

interface InviteNavigationProps {
  isOpened: boolean;
  c: InviteColors;
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  /** Optional list of rendered section IDs, used to filter nav items */
  activeSections?: string[];
  tracking?: InviteTrackingContext;
  /** The story item's label: "Casal" on a wedding, "História" on a birthday. */
  storyLabel?: string;
  /** The guest has answered: the last item leads to their answer. */
  answered?: boolean;
}

const ALL_NAV_ITEMS: NavItem[] = [
  { id: "home", icon: <Heart size={18} />, label: "Início", sectionId: "hero" },
  { id: "story-nav", icon: <History size={18} />, label: "Casal", sectionId: "story" },
  { id: "event-nav", icon: <Calendar size={18} />, label: "Evento", sectionId: "program" },
  { id: "gal-nav", icon: <ImgIcon size={18} />, label: "Galeria", sectionId: "gallery" },
  { id: "rsvp-nav", icon: <Check size={18} />, label: "Confirmar", sectionId: "rsvp" },
];

export default function InviteNavigation({
  isOpened,
  c,
  theme,
  setTheme,
  activeSections,
  tracking,
  storyLabel = "Casal",
  answered = false,
}: InviteNavigationProps) {
  const [activeSection, setActiveSection] = useState<string>("hero");
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Filter nav items to those whose section is actually rendered
  const visibleItems = ALL_NAV_ITEMS.map(item => (
    item.id === "story-nav" ? { ...item, label: storyLabel } : item.id === "rsvp-nav" && answered ? { ...item, label: "Resposta" } : item
  )).filter(item => {
    if (item.sectionId === "hero") return true; // always show home
    if (!activeSections) return true;           // show all if no filter provided
    return activeSections.includes(item.sectionId);
  });

  useEffect(() => {
    if (!isOpened) return;

    observerRef.current?.disconnect();

    const sectionIds = ["hero", "story", "program", "gallery", "rsvp", "messages", "seating", "registry"];

    observerRef.current = new IntersectionObserver(
      (entries) => {
        // Find the topmost intersecting section
        const intersecting = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (intersecting.length > 0) {
          setActiveSection(intersecting[0].target.id);
        }
      },
      { threshold: 0.35 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observerRef.current?.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, [isOpened]);

  if (!isOpened) return null;

  const scrollTo = (sectionId: string) => {
    trackInviteFeature("nav", "section_clicked", tracking, { section: sectionId });
    if (sectionId === "hero") {
      window.scrollTo({ top: 0, behavior: scrollBehaviour() });
    } else {
      // The answer's own card, not the countdown above it: the question and its buttons are what they came for.
      const target = (sectionId === "rsvp" && document.getElementById("rsvp-card")) || document.getElementById(sectionId);
      target?.scrollIntoView({ behavior: scrollBehaviour() });
    }
  };

  return (
    <>
      <nav aria-label="Partes do convite" className="nav-slide-up invite-nav" style={{ animationDelay: "1s" }}>
        <div
          className="invite-nav-inner"
          style={{
            border: `1.5px solid ${c.primary}30`,
            background: c.nav ?? (theme === "dark" ? "rgba(18, 18, 18, 0.88)" : "rgba(255, 255, 255, 0.88)"),
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
          }}
        >
          {visibleItems.map((item) => {
            const isActive = activeSection === item.sectionId ||
              (item.sectionId === "hero" && activeSection === "hero");
            return (
              <button
                key={item.id}
                id={item.id}
                onClick={() => scrollTo(item.sectionId)}
                className="invite-nav-btn"
                aria-current={isActive ? "true" : undefined}
                style={{
                  color: isActive ? c.primary : c.text,
                  position: "relative",
                }}
              >
                {/* Active indicator pill */}
                <AnimatePresence>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ type: "spring", stiffness: 300, damping: 28 }}
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "0.75rem",
                        background: `${c.primary}15`,
                        border: `1px solid ${c.primary}25`,
                        zIndex: 0,
                      }}
                    />
                  )}
                </AnimatePresence>
                <span
                  style={{
                    color: isActive ? c.primary : c.text,
                    display: "inline-flex",
                    position: "relative",
                    zIndex: 1,
                    transition: "color 0.2s",
                  }}
                >
                  {item.icon}
                </span>
                <span
                  className="invite-nav-label"
                  style={{
                    color: isActive ? c.primary : c.text,
                    opacity: isActive ? 1 : 0.75,
                    position: "relative",
                    zIndex: 1,
                    transition: "color 0.2s, opacity 0.2s",
                  }}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="invite-theme-toggle" style={{ display: isOpened ? "flex" : "none" }}>
        <button
          onClick={() => {
            const next = theme === "dark" ? "light" : "dark";
            setTheme(next);
            trackInviteFeature("theme", "changed", tracking, { to: next });
          }}
          className="invite-theme-btn"
          aria-label={theme === "dark" ? "Ver com fundo claro" : "Ver com fundo escuro"}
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
            boxShadow: `0 10px 30px rgba(0,0,0,0.1)`,
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={theme}
              initial={{ rotate: -30, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 30, opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{ display: "inline-flex" }}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </>
  );
}

