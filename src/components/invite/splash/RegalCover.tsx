"use client";
import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import RegalPortrait from "../RegalPortrait";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";

/**
 * The "regal" cover (birthdays): the birthday girl's photo large in a gold
 * arch under a crown, her name in script, the date and the open button. The
 * same look as the "Princesa de Deus" opening screen, sized to a phone screen
 * and scrolling on a very short one so the button can always be reached.
 */
export default function RegalCover({
  inv,
  c,
  f,
  addressee,
  partySize,
  firstName,
  handleOpenInvite,
  sanitizeText,
  formatDate
}: CoverProps) {
  const reduce = useReducedMotion();
  // Her first name: the invitation's own title when it has one.
  const name = inv.eventTitle?.trim() || firstName.split(/\s+/)[0] || firstName;
  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay } });
  const gold = `linear-gradient(180deg, #FFF0BF 0%, ${c.primary} 55%, ${c.secondary} 130%)`;
  return (
    <>
      {/* The splash is a fixed box that doesn't scroll by default; this cover
          is taller than a short phone, so let it (centred when it fits). */}
      <style dangerouslySetInnerHTML={{ __html: ".invite-splash:has([data-testid=\"regal-cover\"]) { overflow-y: auto !important; justify-content: safe center !important; padding-bottom: env(safe-area-inset-bottom); }" }} />
      <div
        data-testid="regal-cover"
        style={{
          position: "relative",
          zIndex: 10,
          width: "100%",
          maxWidth: 520,
          minHeight: "100%",
          boxSizing: "border-box",
          padding: "1.4rem 1.5rem 2.2rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "clamp(0.5rem, 1.6vh, 1rem)",
          textAlign: "center"
        }}
      >
        {/* A soft glow over the whole cover. */}
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, background: `radial-gradient(ellipse at 50% 42%, ${c.primary}26 0%, ${c.secondary}18 38%, transparent 70%)`, pointerEvents: "none" }} />

        <motion.div {...rise(0.1)} style={{ position: "relative", fontFamily: `'${f.body}', sans-serif`, fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.34em", textTransform: "uppercase", color: c.muted }}>
          {sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}
        </motion.div>

        {/* Sized by the screen's height too, so crown, photo, name and button fit a phone. */}
        <RegalPortrait inv={inv} c={c} f={f} width="min(62vw, 30vh, 290px)" compact />

        <motion.h1
          {...rise(0.8)}
          style={{
            position: "relative",
            margin: 0,
            fontFamily: "'Alex Brush', 'Great Vibes', cursive",
            fontWeight: 400,
            fontSize: "clamp(2.8rem, min(15vw, 8vh), 4.6rem)",
            lineHeight: 1.1,
            color: c.primary,
            backgroundImage: gold,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            overflowWrap: "anywhere",
            paddingInline: "0.2em"
          }}
        >
          {name}
        </motion.h1>

        <motion.div {...rise(1)} style={{ position: "relative", fontFamily: `'${f.heading}', serif`, fontStyle: "italic", fontSize: "clamp(0.9rem, 3.6vw, 1.1rem)", letterSpacing: "0.2em", textTransform: "uppercase", color: c.primary }}>
          Princesa de Deus
        </motion.div>

        <div style={{ position: "relative", fontFamily: `'${f.body}', sans-serif`, fontSize: "0.78rem", letterSpacing: "0.14em", textTransform: "uppercase", color: c.text, opacity: 0.85 }}>
          {formatDate(inv.eventDate || "")}
        </div>

        {addressee && (
          <SplashAddressee name={addressee} f={f} labelColor={c.muted} nameColor={c.primary} style={{ position: "relative", fontSize: "clamp(1.1rem, 4.6vw, 1.4rem)" }} />
        )}
        {partySize && <SplashPartySize text={partySize} f={f} c={c} onDark style={{ position: "relative" }} />}

        <motion.button
          className="splash-open-btn"
          initial={reduce ? false : { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
          onClick={handleOpenInvite}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          style={{
            position: "relative",
            flexShrink: 0,
            marginTop: "0.4rem",
            fontFamily: `'${f.body}', sans-serif`,
            fontSize: "0.82rem",
            textTransform: "uppercase",
            letterSpacing: "0.18em",
            color: c.onPrimary ?? "#ffffff",
            background: `linear-gradient(135deg, #FFF0BF, ${c.primary} 45%, ${c.primary})`,
            border: "none",
            borderRadius: "999px",
            padding: "1.05rem 2.4rem",
            cursor: "pointer",
            fontWeight: 700,
            boxShadow: `0 10px 28px ${c.primary}55`
          }}
        >
          {sanitizeText(inv.splashButton, "Abrir o convite")}
        </motion.button>
      </div>
    </>
  );
}
