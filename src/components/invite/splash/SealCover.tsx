"use client";
import { motion } from "framer-motion";
import { coupleInitials } from "@/lib/couple-names";
import WaxSeal from "../WaxSeal";
import { SplashPartySize, type CoverProps } from "./shared";
import { coverEventLabel, defaultSplashIntro, invitationType } from "@/lib/invitation-types";

/**
 * The "seal" cover: the guest's name on a paper tag hanging from the top, the
 * couple's initials pressed into a wax seal inside a crescent of leaves, their
 * names and the date, and a button to break the seal. Sized to fit a short
 * phone screen without scrolling.
 */
export default function SealCover({
  inv,
  c,
  f,
  theme,
  addressee,
  partySize,
  firstName,
  secondName,
  handleOpenInvite,
  sanitizeText,
  formatDate
}: CoverProps) {
  // A cover photo sits faded under a light (or, in dark mode, dark) veil
  // here, so the text keeps the page's own ink either way.
  const ink = theme === "dark" ? "#ffffff" : c.text;
  const shadow = "none";
  return (
    <motion.div
      data-testid="seal-cover"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      style={{
        position: "relative",
        zIndex: 10,
        width: "100%",
        maxWidth: 520,
        // minHeight, not height: if the screen is shorter than the content
        // (a browser bar eating space), the splash scrolls to the button.
        minHeight: "100%",
        boxSizing: "border-box",
        padding: "0 1.5rem 2.5rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center"
      }}
    >
      {/* The tag hangs from the top edge on a string. */}
      <div style={{ width: 1, height: "clamp(1.5rem, 6vh, 3.5rem)", background: c.primary, opacity: 0.7 }} />
      <motion.div
        initial={{ rotate: -10, y: -12, opacity: 0 }}
        animate={{ rotate: -4, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 90, damping: 8, delay: 0.3 }}
        style={{
          position: "relative",
          maxWidth: "100%",
          boxSizing: "border-box",
          padding: "1.2rem 1.4rem 0.8rem",
          borderRadius: "6px 6px 14px 14px",
          background: theme === "dark" ? "#2A2620" : "#EFE3CB",
          boxShadow: "0 6px 16px rgba(0,0,0,0.14)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.1rem"
        }}
      >
        <span style={{ position: "absolute", top: 7, width: 8, height: 8, borderRadius: "50%", background: c.bg, border: `1px solid ${c.primary}55` }} />
        <span style={{ fontFamily: `'${f.body}', sans-serif`, fontSize: "0.6rem", fontWeight: 700, letterSpacing: "0.3em", color: theme === "dark" ? "#E6DAC0" : "#6E5A30" }}>
          {addressee ? "PARA" : sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv))).toUpperCase()}
        </span>
        {addressee && (
          <span
            data-testid="splash-addressee"
            style={{
              fontFamily: "'Caveat', cursive",
              fontWeight: 700,
              fontSize: "clamp(1.4rem, 6vw, 1.9rem)",
              lineHeight: 1.1,
              color: theme === "dark" ? "#FBF8F1" : "#2E2A1C",
              overflowWrap: "anywhere",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden"
            }}
          >
            {addressee}
          </span>
        )}
      </motion.div>

      {/* minHeight auto: on a short screen (a phone on its side) this keeps its
          height and pushes the button down, where the splash scrolls to it,
          instead of overflowing on top of it. */}
      <div style={{ flex: 1, minHeight: "auto", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.6rem", width: "100%" }}>
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: "spring", stiffness: 110, damping: 12 }}>
          <WaxSeal initials={coupleInitials(inv)} primary={c.primary} size="min(52vw, 30vh, 240px)" />
        </motion.div>
        <div style={{ fontFamily: `'${f.body}', sans-serif`, fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.3em", color: c.primary, textShadow: shadow }}>
          {coverEventLabel(invitationType(inv))}
        </div>
        <h1 style={{ margin: 0, fontFamily: "'Great Vibes', cursive", fontWeight: 400, fontSize: "clamp(2.2rem, min(10vw, 9vh), 3.2rem)", lineHeight: 1.1, color: ink, textShadow: shadow, overflowWrap: "anywhere" }}>
          {firstName}
          {secondName && (
            <>
              {" "}
              <span style={{ color: c.primary }}>&amp;</span> {secondName}
            </>
          )}
        </h1>
        <div style={{ fontFamily: `'${f.body}', sans-serif`, fontSize: "0.8rem", letterSpacing: "0.14em", textTransform: "uppercase", color: ink, opacity: 0.85, textShadow: shadow }}>
          {formatDate(inv.eventDate || "")}
        </div>
        {partySize && <SplashPartySize text={partySize} f={f} c={c} onDark={theme === "dark"} />}
      </div>

      <motion.button
        className="splash-open-btn"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.8 }}
        onClick={handleOpenInvite}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        style={{
          flexShrink: 0,
          fontFamily: `'${f.body}', sans-serif`,
          fontSize: "0.82rem",
          textTransform: "uppercase",
          letterSpacing: "0.18em",
          color: c.onFill ?? "#ffffff",
          background: c.primary,
          border: "none",
          borderRadius: "999px",
          padding: "1.05rem 2.4rem",
          cursor: "pointer",
          fontWeight: 700,
          boxShadow: `0 10px 25px ${c.primary}40`
        }}
      >
        {sanitizeText(inv.splashButton, "Quebrar o Selo")}
      </motion.button>
    </motion.div>
  );
}
