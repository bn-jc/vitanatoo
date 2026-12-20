"use client";
import { motion, useReducedMotion } from "framer-motion";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import RegalPortrait, { regalHighlight } from "../RegalPortrait";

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
  sanitizeText
}: CoverProps) {
  const reduce = useReducedMotion();
  // Her first name: the invitation's own title when it has one.
  const name = inv.eventTitle?.trim() || firstName.split(/\s+/)[0] || firstName;
  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.8, delay } });
  const hi = regalHighlight(c);
  const gold = `linear-gradient(180deg, ${hi} 0%, ${c.primary} 55%, ${c.secondary} 130%)`;
  return (
    <>
      {/* The splash is a fixed box that doesn't scroll by default; this cover
          is taller than a short phone, so let it (centred when it fits). */}
      <style dangerouslySetInnerHTML={{ __html: ".invite-splash:has([data-testid=\"regal-cover\"]) { overflow-y: auto !important; overflow-x: hidden !important; justify-content: safe center !important; padding-bottom: env(safe-area-inset-bottom); } .regal-cover { --rw: min(72vw, 36vh, 320px); gap: clamp(0.6rem, 2vh, 1.2rem); } .regal-cover-name { font-size: clamp(3.2rem, min(18vw, 9vh), 5.2rem); } @supports (height: 1dvh) { .regal-cover { --rw: min(72vw, 36dvh, 320px); gap: clamp(0.6rem, 2dvh, 1.2rem); } .regal-cover-name { font-size: clamp(3.2rem, min(18vw, 9dvh), 5.2rem); } }" }} />
      <div
        data-testid="regal-cover"
        className="regal-cover"
        style={{
          position: "relative",
          zIndex: 10,
          width: "100%",
          maxWidth: 520,
          minHeight: "100%",
          boxSizing: "border-box",
          padding: "1rem 1.5rem calc(1.4rem + env(safe-area-inset-bottom))",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center"
        }}
      >
        {/* A soft glow over the whole cover. */}
        <div aria-hidden="true" style={{ position: "fixed", inset: 0, background: `radial-gradient(ellipse at 50% 42%, ${c.primary}26 0%, ${c.secondary}18 38%, transparent 70%)`, pointerEvents: "none" }} />


        {/* Sized by the screen's height too, so crown, photo, name and button fit a phone. */}
        <RegalPortrait inv={inv} c={c} f={f} width="var(--rw)" compact />

        <motion.h1
          className="regal-name regal-cover-name"
          {...rise(0.7)}
          style={{
            position: "relative",
            margin: 0,
            fontFamily: "'Alex Brush', 'Great Vibes', cursive",
            fontWeight: 400,
            lineHeight: 1.35,
            color: c.primary,
            backgroundImage: gold,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            overflowWrap: "anywhere",
            paddingInline: "0.3em",
            paddingBlock: "0.1em 0.18em",
            marginBlock: "-0.15em -0.12em"
          }}
        >
          {name}
        </motion.h1>



        {addressee && (
          <SplashAddressee name={addressee} f={f} labelColor={c.muted} nameColor={c.primary} style={{ position: "relative", fontSize: "clamp(1.1rem, 4.6vw, 1.4rem)" }} />
        )}
        {partySize && <SplashPartySize text={partySize} f={f} c={c} onDark style={{ position: "relative" }} />}

        <motion.button
          className="splash-open-btn"
          initial={reduce ? false : { opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.7 }}
          onClick={handleOpenInvite}
          whileHover={{ scale: 1.03 }}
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
            background: `linear-gradient(135deg, ${hi}, ${c.primary} 45%, ${c.primary})`,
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
