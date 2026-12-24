"use client";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";

/** The "clean" cover: the couple's names, the date and an open button, centred over the backdrop. */
export default function CleanCover({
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
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, ease: "easeOut" }}
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        maxWidth: "600px",
        padding: "2rem",
        boxSizing: "border-box",
        textAlign: "center",
        zIndex: 10
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 0.85, y: 0 }}
        transition={{ delay: 0.2, duration: 1.2 }}
        style={{
          fontFamily: `'${f.heading}', serif`,
          fontSize: "0.85rem",
          textTransform: "uppercase",
          letterSpacing: "0.25em",
          color: c.primary,
          marginBottom: "1.5rem",
          fontWeight: 700,
          textShadow: inv.splashImage ? "0 2px 8px rgba(0,0,0,0.4)" : "none"
        }}
      >
        {sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}
      </motion.div>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 120 }}
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: theme === "dark" ? "rgba(255,255,255,0.06)" : `${c.primary}12`,
          border: `1px solid ${c.primary}30`,
          margin: "0 auto 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}
      >
        <Heart fill={c.primary} color={c.primary} size={18} className="anim-float" />
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 1.4 }}
        style={{
          fontFamily: `'${f.heading}', serif`,
          fontSize: "clamp(2.2rem, min(8vw, 9vh), 3.8rem)",
          color: theme === "dark" ? "#ffffff" : "#111111",
          margin: "1rem 0",
          lineHeight: 1.25,
          fontWeight: 500,
          textShadow: inv.splashImage ? "0 4px 12px rgba(0,0,0,0.5)" : "none"
        }}
      >
        {firstName}{" "}
        {secondName && (
          <>
            <span
              style={{
                fontFamily: `'${f.body}', sans-serif`,
                fontSize: "clamp(1.5rem, min(5vw, 6vh), 2.5rem)",
                display: "block",
                margin: "0.2rem 0",
                color: c.primary,
                opacity: 0.8
              }}
            >
              &
            </span>{" "}
            {secondName}
          </>
        )}
      </motion.h1>

      <motion.div
        initial={{ width: 0 }}
        animate={{ width: "60px" }}
        transition={{ delay: 0.8, duration: 1 }}
        // Tighter with a guest's name and party size below: the splash can't scroll.
        style={{ height: "1px", background: c.primary, opacity: 0.4, margin: addressee ? "1.25rem auto" : "2rem auto" }}
      />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.9 }}
        transition={{ delay: 1, duration: 1.3 }}
        style={{
          fontSize: "0.9rem",
          color: inv.splashImage ? "white" : c.text,
          letterSpacing: "0.12em",
          fontWeight: 500,
          textTransform: "uppercase",
          marginBottom: addressee ? "1.5rem" : "3rem",
          textShadow: inv.splashImage ? "0 2px 8px rgba(0,0,0,0.5)" : "none"
        }}
      >
        {formatDate(inv.eventDate || "")}
      </motion.div>

      {addressee && (
        <SplashAddressee
          name={addressee}
          f={f}
          labelColor={inv.splashImage ? "rgba(255,255,255,0.8)" : c.muted}
          nameColor={inv.splashImage ? "#ffffff" : c.primary}
          style={{
            marginBottom: partySize ? "0.6rem" : "2rem",
            fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)",
            textShadow: inv.splashImage ? "0 2px 8px rgba(0,0,0,0.5)" : "none"
          }}
        />
      )}
      {partySize && (
        <SplashPartySize
          text={partySize}
          f={f}
          c={c}
          onDark={!!inv.splashImage}
          style={{ marginBottom: "1.5rem" }}
        />
      )}

      <motion.button
        className="splash-open-btn"
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 1 }}
        onClick={handleOpenInvite}
        style={{
          fontFamily: `'${f.body}', sans-serif`,
          fontSize: "0.85rem",
          textTransform: "uppercase",
          letterSpacing: "0.2em",
          color: c.onFill ?? "#ffffff",
          background: c.primary,
          border: "none",
          borderRadius: "999px",
          padding: "1.1rem 2.8rem",
          cursor: "pointer",
          fontWeight: 700,
          boxShadow: `0 10px 25px ${c.primary}40`,
        }}
        whileHover={{ scale: 1.05, boxShadow: `0 15px 30px ${c.primary}60` }}
        whileTap={{ scale: 0.97 }}
      >
        {sanitizeText(inv.splashButton, "Entrar")}
      </motion.button>
    </motion.div>
  );
}
