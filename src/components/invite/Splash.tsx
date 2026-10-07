"use client";
import React from "react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { type Invitation, type InviteColors, type InviteFonts } from "@/lib/invitations";
import { getShortPartySizeText } from "@/lib/date-utils";
import { coupleInitials, formatCoupleNames, inCoupleOrder } from "@/lib/couple-names";
import type { TemplateDecoration } from "@/lib/templates";
import FloralCorners from "./FloralCorners";
import WaxSeal from "./WaxSeal";

interface SplashProps {
  isOpened: boolean;
  isClosing: boolean;
  envelopeState: "closed" | "opening" | "open" | "slid-out";
  inv: Invitation;
  theme: "light" | "dark";
  c: InviteColors;
  f: InviteFonts;
  handleOpenInvite: () => void;
  sanitizeText: (text: string | null | undefined, fallback?: string) => string;
  formatDate: (dateStr: string) => string;
  /** The guest this invite was sent to; the envelope is addressed to them.
   * Absent on the unpersonalized preview and the demos. */
  guestName?: string | null;
  /** How many people the guest's invite is for; shown under their name when 2+. */
  guestCount?: number | null;
  /** Corner flowers, drawn behind the envelope/clean splash too. */
  decoration?: TemplateDecoration;
}

export default function Splash({
  isOpened,
  isClosing,
  envelopeState,
  inv,
  theme,
  c,
  f,
  handleOpenInvite,
  sanitizeText,
  formatDate,
  guestName,
  guestCount,
  decoration
}: SplashProps) {
  if (isOpened || inv.showSplash === false) return null;
  const addressee = guestName?.trim() || "";
  const partySize = addressee ? getShortPartySizeText(guestCount) : null;
  const [firstName, secondName] = inCoupleOrder(inv.groomName, inv.brideName, inv.nameOrder);

  return (
    <div
      style={{
        height: "100vh",
        minHeight: "100%",
        width: "100%",
        background:
          inv.splashStyle === "gatefold" && isClosing
            ? "transparent"
            : theme === "dark"
            ? "#121212"
            : "#fdfbf7",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        transition: "background 0.8s ease-in-out, opacity 0.8s ease-in-out"
      }}
      className={isClosing && inv.splashStyle !== "gatefold" ? "fade-out" : ""}
    >
      {/* Background decoration (Only if not using hero or gatefold, which have their own styled door/backdrop) */}
      {inv.splashStyle !== "hero" && inv.splashStyle !== "gatefold" && (
        inv.splashImage ? (
          <>
            <img
              src={inv.splashImage || undefined}
              alt=""
              style={{
                position: "absolute",
                top: "-5%",
                left: "-5%",
                width: "110%",
                height: "110%",
                objectFit: "cover",
                opacity: 0.35,
                filter: "blur(4px)"
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: theme === "dark" ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.4)"
              }}
            />
          </>
        ) : (
          <div
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0.05,
              backgroundImage: `radial-gradient(${c.primary} 1px, transparent 1px)`,
              backgroundSize: "40px 40px"
            }}
          />
        )
      )}

      {decoration === "flowers" && inv.splashStyle !== "hero" && inv.splashStyle !== "gatefold" && (
        <FloralCorners primary={c.primary} theme={theme} />
      )}
      {inv.splashStyle === "seal" ? (
        <SealCover
          inv={inv}
          c={c}
          f={f}
          theme={theme}
          addressee={addressee}
          partySize={partySize}
          firstName={firstName}
          secondName={secondName}
          handleOpenInvite={handleOpenInvite}
          sanitizeText={sanitizeText}
          formatDate={formatDate}
        />
      ) : inv.splashStyle === "clean" ? (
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
            {sanitizeText(inv.splashIntro, "Convite de Casamento")}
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
              fontSize: "clamp(2.2rem, 8vw, 3.8rem)",
              color: theme === "dark" ? "#ffffff" : "#111111",
              margin: "1rem 0",
              lineHeight: 1.25,
              fontWeight: 500,
              textShadow: inv.splashImage ? "0 4px 12px rgba(0,0,0,0.5)" : "none"
            }}
          >
            {firstName}{" "}
            <span
              style={{
                fontFamily: `'${f.body}', sans-serif`,
                fontSize: "clamp(1.5rem, 5vw, 2.5rem)",
                display: "block",
                margin: "0.2rem 0",
                color: c.primary,
                opacity: 0.8
              }}
            >
              &
            </span>{" "}
            {secondName}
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
              color: "#ffffff",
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
      ) : inv.splashStyle === "hero" ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
            overflow: "hidden"
          }}
        >
          {/* Ken Burns zooming backdrop image */}
          <motion.div
            initial={{ scale: 1.05 }}
            animate={{ scale: 1.15 }}
            transition={{ duration: 15, ease: "linear", repeat: Infinity, repeatType: "reverse" }}
            style={{
              position: "absolute",
              top: "-5%",
              left: "-5%",
              width: "110%",
              height: "110%",
              backgroundImage: `url(${
                inv.splashImage ||
                "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070"
              })`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              zIndex: 1
            }}
          />
          {/* Elegant dark overlay gradient */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0.7) 100%)",
              zIndex: 2
            }}
          />

          {/* Foreground content card */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            style={{
              position: "relative",
              zIndex: 3,
              width: "95%",
              maxWidth: "460px",
              padding: "3rem 2rem",
              boxSizing: "border-box",
              textAlign: "center",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: "1.5rem",
              background: "rgba(0, 0, 0, 0.4)",
              backdropFilter: "blur(12px)",
              boxShadow: "0 30px 60px rgba(0,0,0,0.4)"
            }}
          >
            <div
              style={{
                fontFamily: `'${f.heading}', serif`,
                fontSize: "0.75rem",
                textTransform: "uppercase",
                letterSpacing: "0.3em",
                color: "#f3e1c9",
                marginBottom: "1.5rem",
                fontWeight: 700
              }}
            >
              {sanitizeText(inv.splashIntro, "Convite de Casamento")}
            </div>

            <h1
              style={{
                fontFamily: `'${f.heading}', serif`,
                fontSize: "clamp(2rem, 6vw, 3rem)",
                color: "#ffffff",
                margin: "1rem 0",
                lineHeight: 1.2,
                fontWeight: 500,
                textShadow: "0 2px 10px rgba(0,0,0,0.5)"
              }}
            >
              {firstName}{" "}
              <span
                style={{
                  fontFamily: `'${f.body}', sans-serif`,
                  fontSize: "clamp(1.2rem, 4vw, 2rem)",
                  color: "#f3e1c9",
                  opacity: 0.9
                }}
              >
                &
              </span>{" "}
              {secondName}
            </h1>

            <div
              style={{ width: "50px", height: "1px", background: "#f3e1c9", opacity: 0.5, margin: "1.5rem auto" }}
            />

            <div
              style={{
                fontSize: "0.85rem",
                color: "#f3e1c9",
                letterSpacing: "0.15em",
                fontWeight: 500,
                textTransform: "uppercase",
                marginBottom: addressee ? "2rem" : "3rem",
                textShadow: "0 2px 6px rgba(0,0,0,0.5)"
              }}
            >
              {formatDate(inv.eventDate || "")}
            </div>

            {addressee && (
              <SplashAddressee
                name={addressee}
                f={f}
                labelColor="rgba(243,225,201,0.8)"
                nameColor="#ffffff"
                style={{
                  marginBottom: partySize ? "0.6rem" : "2.5rem",
                  fontSize: "clamp(1.1rem, 4.5vw, 1.35rem)",
                  textShadow: "0 2px 10px rgba(0,0,0,0.5)"
                }}
              />
            )}
            {partySize && (
              <SplashPartySize text={partySize} f={f} c={c} onDark style={{ marginBottom: "2rem" }} />
            )}

            <motion.button
              className="splash-open-btn"
              onClick={handleOpenInvite}
              style={{
                fontFamily: `'${f.body}', sans-serif`,
                fontSize: "0.8rem",
                textTransform: "uppercase",
                letterSpacing: "0.2em",
                color: "#2b2520",
                background: "#f3e1c9",
                border: "none",
                borderRadius: "999px",
                padding: "1rem 2.8rem",
                cursor: "pointer",
                fontWeight: 700,
                boxShadow: "0 10px 20px rgba(0,0,0,0.3)",
              }}
              whileHover={{
                scale: 1.05,
                background: "#ffffff",
                boxShadow: "0 15px 25px rgba(255,255,255,0.2)"
              }}
              whileTap={{ scale: 0.98 }}
            >
              {sanitizeText(inv.splashButton, "Abrir Convite")}
            </motion.button>
          </motion.div>
        </div>
      ) : inv.splashStyle === "gatefold" ? (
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
                {sanitizeText(inv.splashIntro, "Convite de Casamento")}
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
                {firstName} & {secondName}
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
                onClick={handleOpenInvite}
                style={{
                  fontSize: "0.65rem",
                  color: c.primary,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginTop: "1rem",
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                {sanitizeText(inv.splashButton, "Abrir Convite")}
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        /* Envelope Wrapper */
        <div
          style={{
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
                {sanitizeText(inv.splashIntro, "Convite de Casamento")}
              </div>
              <div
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
                {formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}
              </div>
              <div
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
              onClick={handleOpenInvite}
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
              onDark={!!inv.splashImage}
              style={{ marginTop: "1.75rem" }}
            />
          )}

          {/* Instruction tooltip */}
          {envelopeState === "closed" && (
            <motion.div
              onClick={handleOpenInvite}
              style={{
                marginTop: partySize ? "1.25rem" : "2.5rem",
                color: inv.splashImage ? "white" : c.text,
                fontFamily: `'${f.body}', sans-serif`,
                fontSize: "0.72rem",
                textTransform: "uppercase",
                letterSpacing: "0.15em",
                opacity: 0.85,
                whiteSpace: "nowrap",
                cursor: "pointer",
                fontWeight: 700,
                textShadow: inv.splashImage ? "0 2px 8px rgba(0,0,0,0.5)" : "none"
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
              {sanitizeText(inv.splashButton, "Clique no lacre de cera para abrir")}
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}

/** "Para {name}": who this invite was sent to, on every splash style. The
 * size and position come from `style`; the colours from the splash it sits on. */
function SplashAddressee({
  name,
  f,
  labelColor,
  nameColor,
  singleLine = false,
  style
}: {
  name: string;
  f: InviteFonts;
  labelColor: string;
  nameColor: string;
  /** One line with an ellipsis, instead of wrapping onto a second line. */
  singleLine?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-testid="splash-addressee"
      style={{
        maxWidth: "100%",
        textAlign: "center",
        fontFamily: `'${f.heading}', serif`,
        fontWeight: 600,
        lineHeight: 1.25,
        color: nameColor,
        ...(singleLine
          ? { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }
          : // At most two lines: the splash can't scroll, so a very long
            // name mustn't push the open button off a short phone screen.
            {
              overflowWrap: "anywhere",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden"
            }),
        ...style
      }}
    >
      <span
        style={{
          fontFamily: `'${f.body}', sans-serif`,
          fontSize: "0.6rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.25em",
          color: labelColor
        }}
      >
        Para
      </span>{" "}
      {name}
    </div>
  );
}

/** "Válido para 3 pessoas": a small pill under the addressee, in a tint of
 * the invitation's main colour so it reads apart from the name above it
 * (translucent white instead on a photo or a dark card). */
function SplashPartySize({
  text,
  f,
  c,
  onDark = false,
  style
}: {
  text: string;
  f: InviteFonts;
  c: InviteColors;
  onDark?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-testid="splash-party-size"
      style={{
        width: "fit-content",
        maxWidth: "100%",
        marginLeft: "auto",
        marginRight: "auto",
        padding: "0.3rem 0.85rem",
        borderRadius: "999px",
        boxSizing: "border-box",
        background: onDark ? "rgba(255,255,255,0.14)" : `${c.primary}14`,
        border: `1px solid ${onDark ? "rgba(255,255,255,0.4)" : `${c.primary}45`}`,
        backdropFilter: onDark ? "blur(6px)" : undefined,
        color: onDark ? "#ffffff" : c.primary,
        fontFamily: `'${f.body}', sans-serif`,
        fontSize: "0.66rem",
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.16em",
        lineHeight: 1.4,
        textAlign: "center",
        ...style
      }}
    >
      {text}
    </div>
  );
}

/**
 * The "seal" cover: the guest's name on a paper tag hanging from the top, the
 * couple's initials pressed into a wax seal inside a crescent of leaves, their
 * names and the date, and a button to break the seal. Sized to fit a short
 * phone screen without scrolling.
 */
function SealCover({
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
}: {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  theme: "light" | "dark";
  addressee: string;
  partySize: string | null;
  firstName: string;
  secondName: string;
  handleOpenInvite: () => void;
  sanitizeText: (text: string | null | undefined, fallback?: string) => string;
  formatDate: (dateStr: string) => string;
}) {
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
        height: "100%",
        boxSizing: "border-box",
        padding: "0 1.5rem 1.5rem",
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
          {addressee ? "PARA" : sanitizeText(inv.splashIntro, "Convite de Casamento").toUpperCase()}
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

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.6rem", width: "100%" }}>
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.5, type: "spring", stiffness: 110, damping: 12 }}>
          <WaxSeal initials={coupleInitials(inv)} primary={c.primary} size="min(52vw, 30vh, 240px)" />
        </motion.div>
        <div style={{ fontFamily: `'${f.body}', sans-serif`, fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.3em", color: c.primary, textShadow: shadow }}>
          O CASAMENTO DE
        </div>
        <h1 style={{ margin: 0, fontFamily: "'Great Vibes', cursive", fontWeight: 400, fontSize: "clamp(2.2rem, 10vw, 3.2rem)", lineHeight: 1.1, color: ink, textShadow: shadow, overflowWrap: "anywhere" }}>
          {firstName} <span style={{ color: c.primary }}>&amp;</span> {secondName}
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
          color: "#ffffff",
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
