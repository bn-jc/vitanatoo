"use client";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";

/** The "gatefold" cover: two doors that slide apart, with a card and a gold seal button in the middle. */
export default function GatefoldCover({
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
  formatDate,
  isClosing
}: CoverProps & { isClosing: boolean }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        width: "100%",
        height: "100%",
        overflow: "hidden"
      }}
    >
      {/* Left Door */}
      <motion.div
        animate={{ x: isClosing ? "-100%" : "0%" }}
        transition={{ duration: 0.8, ease: [0.85, 0, 0.15, 1] }}
        style={{
          width: "50%",
          height: "100%",
          background: theme === "dark" ? "#1a1816" : "#fcfaf6",
          borderRight: `1px solid ${c.primary}30`,
          boxShadow: "5px 0 25px rgba(0,0,0,0.05)",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          paddingRight: "2rem",
          boxSizing: "border-box"
        }}
      >
        {/* Visual decoration on left door edge */}
        <div
          style={{
            width: "3px",
            height: "100px",
            background: c.primary,
            opacity: 0.3,
            borderRadius: "999px"
          }}
        />
      </motion.div>

      {/* Right Door */}
      <motion.div
        animate={{ x: isClosing ? "100%" : "0%" }}
        transition={{ duration: 0.8, ease: [0.85, 0, 0.15, 1] }}
        style={{
          width: "50%",
          height: "100%",
          background: theme === "dark" ? "#1a1816" : "#fcfaf6",
          borderLeft: `1px solid ${c.primary}30`,
          boxShadow: "-5px 0 25px rgba(0,0,0,0.05)",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingLeft: "2rem",
          boxSizing: "border-box"
        }}
      >
        {/* Visual decoration on right door edge */}
        <div
          style={{
            width: "3px",
            height: "100px",
            background: c.primary,
            opacity: 0.3,
            borderRadius: "999px"
          }}
        />
      </motion.div>

      {/* Central Opening Button/Badge */}
      <motion.div
        animate={{
          opacity: isClosing ? 0 : 1,
          scale: isClosing ? 0.9 : 1,
          x: "-50%",
          y: "-50%"
        }}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          zIndex: 20,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          width: "90%",
          maxWidth: "380px"
        }}
      >
        <div
          style={{
            background:
              theme === "dark" ? "rgba(20, 18, 16, 0.95)" : "rgba(252, 250, 246, 0.95)",
            border: `1.5px solid ${c.primary}`,
            borderRadius: "2rem",
            padding: "2.5rem 2rem",
            boxShadow: "0 20px 50px rgba(0,0,0,0.15)",
            backdropFilter: "blur(10px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%"
          }}
        >
          <div
            style={{
              fontFamily: `'${f.heading}', serif`,
              fontSize: "0.65rem",
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              color: c.primary,
              marginBottom: "1rem",
              fontWeight: 700
            }}
          >
            {sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}
          </div>
          <div
            style={{
              fontFamily: `'${f.heading}', serif`,
              fontSize: "clamp(1.5rem, 5vw, 2.2rem)",
              color: theme === "dark" ? "#ffffff" : "#111111",
              margin: "0.5rem 0",
              lineHeight: 1.2,
              fontWeight: 600
            }}
          >
            {secondName ? `${firstName} & ${secondName}` : firstName}
          </div>
          <div
            style={{ width: "40px", height: "1px", background: c.primary, opacity: 0.4, margin: "1rem 0" }}
          />
          <div
            style={{
              fontSize: "0.75rem",
              color: c.muted,
              letterSpacing: "0.08em",
              fontWeight: 600,
              textTransform: "uppercase",
              marginBottom: addressee ? "1.25rem" : "2rem"
            }}
          >
            {formatDate(inv.eventDate || "")}
          </div>

          {addressee && (
            <SplashAddressee
              name={addressee}
              f={f}
              labelColor={c.muted}
              nameColor={c.primary}
              style={{ marginBottom: partySize ? "0.6rem" : "1.75rem", fontSize: "clamp(1rem, 4vw, 1.25rem)" }}
            />
          )}
          {partySize && (
            <SplashPartySize text={partySize} f={f} c={c} style={{ marginBottom: "1.5rem" }} />
          )}

          <motion.button
            className="splash-open-btn"
            // Only an icon inside: the same words as the line under it.
            aria-label={sanitizeText(inv.splashButton, "Abrir Convite")}
            onClick={handleOpenInvite}
            style={{
              position: "relative",
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              background:
                "radial-gradient(circle at 35% 35%, #ffeaa7 0%, #d4af37 40%, #aa7c11 75%, #8b6508 100%)",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow:
                "0 10px 25px rgba(0,0,0,0.25), inset 0 2px 4px rgba(255,255,255,0.4), inset 0 -3px 6px rgba(0,0,0,0.4)",
            }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
          >
            <Heart
              fill="#d4af37"
              color="#8b6508"
              size={22}
              style={{ filter: "drop-shadow(1.5px 1.5px 1px rgba(255,255,255,0.35))" }}
            />
          </motion.button>
          <div
            data-opens-invite
            aria-hidden="true"
            onClick={handleOpenInvite}
            style={{
              fontSize: "0.8rem",
              color: c.primary,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              padding: "0.9rem 1rem 0",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            {sanitizeText(inv.splashButton, "Abrir Convite")}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
