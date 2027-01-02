"use client";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { formatCoupleFirstNames, invitationNames } from "@/lib/couple-names";
import { SplashAddressee, SplashPartySize, type CoverProps, type EnvelopeState } from "./shared";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";

/** The default cover: an envelope addressed to the guest; breaking its wax seal slides the card out. */
export default function EnvelopeCover({
  inv,
  c,
  f,
  theme,
  addressee,
  partySize,
  whiteInk,
  handleOpenInvite,
  sanitizeText,
  formatDate,
  envelopeState
}: Omit<CoverProps, "firstName" | "secondName"> & { envelopeState: EnvelopeState }) {
  // The card stays blank until the seal breaks, which would otherwise sit on
  // the names; they're on the front, or above the envelope when it's addressed.
  const cardWaits = envelopeState === "closed";
  return (
    // The whole envelope opens, not only its seal, and a tap while the card is
    // held out moves on (useSplashOpening ignores any other). The seal is the
    // button for keyboards and screen readers: its click comes up here.
    <div
      data-opens-invite
      onClick={handleOpenInvite}
      style={{
        cursor: "pointer",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        maxWidth: "440px",
        padding: "0 1.5rem",
        boxSizing: "border-box"
      }}
    >
      {addressee && (
        <div
          data-testid="envelope-couple"
          style={{
            marginBottom: "1.5rem",
            maxWidth: "100%",
            textAlign: "center",
            fontFamily: `'${f.heading}', serif`,
            fontWeight: 600,
            fontSize: "clamp(1.5rem, min(7vw, 6vh), 2.1rem)",
            lineHeight: 1.2,
            color: whiteInk || theme === "dark" ? "#ffffff" : c.text,
            overflowWrap: "anywhere",
            // The card rises over it, with the same names.
            opacity: envelopeState === "closed" ? 1 : 0,
            transition: "opacity 0.3s"
          }}
        >
          {formatCoupleFirstNames(inv, "bride-first")}
        </div>
      )}

      {/* The Envelope */}
      <div
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: "1.45",
          perspective: 1200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 30px 70px rgba(0,0,0,0.15)",
          borderRadius: "1rem",
          background: "transparent"
        }}
      >
        {/* Pocket back */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: theme === "dark" ? "#2d2a26" : "#fbf9f5",
            border: `1.5px solid ${c.primary}20`,
            borderRadius: "1rem",
            boxShadow: "inset 0 10px 40px rgba(0,0,0,0.06)",
            zIndex: 1
          }}
        />

        {/* The Invitation Card inside */}
        <motion.div
          className="envelope-card"
          style={{
            position: "absolute",
            width: "92%",
            height: "92%",
            background: theme === "dark" ? "#1d1b19" : "#ffffff",
            border: `1.5px solid ${c.primary}35`,
            borderRadius: "0.85rem",
            padding: "2rem 1.5rem",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            boxShadow: "0 12px 35px rgba(0,0,0,0.1)",
            zIndex: 2,
            originY: 0.5
          }}
          animate={
            envelopeState === "closed"
              ? { y: 15, scale: 0.95 }
              : envelopeState === "opening"
              ? { y: 15, scale: 0.95 }
              : envelopeState === "open"
              ? { y: -220, scale: 1.02 }
              : { y: -450, scale: 1.4, opacity: 0 }
          }
          transition={{
            duration: envelopeState === "slid-out" ? 0.7 : 0.8,
            ease: "easeInOut"
          }}
        >
          <div data-testid="envelope-card-content" style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: cardWaits ? 0 : 1, transition: "opacity 0.3s" }}>
          <div
            style={{
              fontFamily: `'${f.heading}', serif`,
              fontSize: "0.65rem",
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              color: c.primary,
              marginBottom: "0.5rem",
              fontWeight: 700
            }}
          >
            {sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}
          </div>
          <div
            className="envelope-card-heart"
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: `${c.primary}12`,
              margin: "0.5rem auto 1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <Heart fill={c.primary} color={c.primary} size={14} className="anim-float" />
          </div>
          <div
            className="envelope-card-names"
            style={{
              fontFamily: `'${f.heading}', serif`,
              fontSize: "clamp(1.4rem, 5vw, 1.9rem)",
              color: theme === "dark" ? "#ffffff" : "#111111",
              margin: "0.5rem 0",
              lineHeight: 1.25,
              fontWeight: 600
            }}
          >
            {/* Bride first here unless the couple chose an order. */}
            {invitationNames(inv, "bride-first")}
          </div>
          <div
            className="envelope-card-rule"
            style={{ width: "30px", height: "1px", background: c.primary, opacity: 0.4, margin: "0.75rem 0" }}
          />
          <div
            style={{
              fontSize: "0.72rem",
              color: c.muted,
              letterSpacing: "0.05em",
              fontWeight: 600,
              textTransform: "uppercase"
            }}
          >
            {formatDate(inv.eventDate || "")}
          </div>
          </div>
        </motion.div>

        {/* Pocket front cover */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            height: "65%",
            background: theme === "dark" ? "#282522" : "#f7f4ed",
            borderTop: `1px solid ${c.primary}10`,
            borderRadius: "0 0 1rem 1rem",
            clipPath: "polygon(0 30%, 50% 68%, 100% 30%, 100% 100%, 0 100%)",
            boxShadow: "0 -8px 25px rgba(0,0,0,0.06)",
            zIndex: 3
          }}
        />

        {/* Addressee, written on the front of the envelope under the seal */}
        {addressee && (
          <SplashAddressee
            name={addressee}
            f={f}
            labelColor={c.muted}
            nameColor={c.primary}
            // One line: the solid strip under the envelope's V is shallow
            // on a phone. The welcome header shows the name in full.
            singleLine
            style={{
              position: "absolute",
              left: "10%",
              right: "10%",
              bottom: "7%",
              zIndex: 4,
              pointerEvents: "none",
              fontSize: "clamp(0.85rem, 3.6vw, 1.1rem)"
            }}
          />
        )}

        {/* No guest to address it to (the preview, demos): the couple's names
            on the front instead, since the closed flap and the seal hide
            them on the card inside. */}
        {!addressee && (
          <div
            data-testid="envelope-couple"
            style={{
              position: "absolute",
              left: "10%",
              right: "10%",
              bottom: "8%",
              zIndex: 4,
              pointerEvents: "none",
              textAlign: "center",
              fontFamily: `'${f.heading}', serif`,
              fontWeight: 600,
              fontSize: "clamp(0.95rem, 4vw, 1.2rem)",
              color: c.primary,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}
          >
            {formatCoupleFirstNames(inv, "bride-first")}
          </div>
        )}

        {/* Envelope Top Flap (Rotating) */}
        <motion.div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "50%",
            background: theme === "dark" ? "#33302c" : "#f1ede2",
            borderRadius: "1rem 1rem 0 0",
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
            borderBottom: `1.5px solid ${c.primary}15`,
            transformOrigin: "top center",
            zIndex: envelopeState === "closed" || envelopeState === "opening" ? 4 : 1
          }}
          animate={{
            rotateX: envelopeState === "closed" ? 0 : 180
          }}
          transition={{
            duration: 0.65,
            ease: "easeInOut"
          }}
        />

        {/* Pulsing guidance ring */}
        {envelopeState === "closed" && (
          <motion.div
            className="splash-ring"
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: "74px",
              height: "74px",
              borderRadius: "50%",
              border: `2px solid ${c.primary}`,
              x: "-50%",
              y: "-50%",
              pointerEvents: "none",
              zIndex: 4
            }}
            animate={{
              scale: [1, 1.35],
              opacity: [0.6, 0]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeOut"
            }}
          />
        )}

        {/* Golden Wax Seal Button */}
        <motion.button
          className="splash-open-btn"
          // Only an icon inside: name it for screen readers, using the
          // couple's own hint text (shown under the seal) when they set one.
          aria-label={sanitizeText(inv.splashButton, "Abrir convite")}
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: "68px",
            height: "68px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 35% 35%, #ffeaa7 0%, #d4af37 40%, #aa7c11 75%, #8b6508 100%)",
            border: "none",
            color: "#8b6508", // the focus ring's colour
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow:
              "0 10px 25px rgba(0,0,0,0.35), inset 0 2px 4px rgba(255,255,255,0.4), inset 0 -3px 6px rgba(0,0,0,0.4)",
            zIndex: 5,
            transform: "translate(-50%, -50%)",
          }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.95 }}
          animate={
            envelopeState === "closed"
              ? { scale: 1, opacity: 1, x: "-50%", y: "-50%" }
              : { scale: 0, opacity: 0, x: "-50%", y: "-50%", pointerEvents: "none" }
          }
          transition={{
            duration: 0.35,
            ease: "easeOut"
          }}
        >
          <Heart
            fill="#d4af37"
            color="#8b6508"
            size={24}
            style={{ filter: "drop-shadow(1.5px 1.5px 1px rgba(255,255,255,0.35))" }}
          />
        </motion.button>
      </div>

      {/* No room on the envelope's front for a second line: under it instead */}
      {partySize && (
        <SplashPartySize
          text={partySize}
          f={f}
          c={c}
          onDark={whiteInk}
          style={{ marginTop: "1.75rem" }}
        />
      )}

      {/* Instruction tooltip */}
      {envelopeState === "closed" && (
        <motion.div
          style={{
            marginTop: partySize ? "1.25rem" : "2.5rem",
            color: whiteInk ? "white" : c.text,
            fontFamily: `'${f.body}', sans-serif`,
            fontSize: "0.85rem",
            lineHeight: 1.4,
            textAlign: "center",
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            fontWeight: 700,
            textShadow: whiteInk ? "0 2px 8px rgba(0,0,0,0.5)" : "none"
          }}
          animate={{
            y: [0, 5, 0]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          {sanitizeText(inv.splashButton, "Toque no envelope para abrir")}
        </motion.div>
      )}
    </div>
  );
}
