"use client";
import { motion } from "framer-motion";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";

/** Behind the card until there's a cover photo: our own drawing (scripts/demo-couples.mjs), for any type of event. */
const NO_PHOTO = "/demo-art/luzes.jpg";

/** The "hero" cover: a slowly zooming full-screen photo under a frosted card. */
export default function HeroCover({
  inv,
  c,
  f,
  addressee,
  partySize,
  firstName,
  secondName,
  handleOpenInvite,
  sanitizeText,
  formatDate
}: CoverProps) {
  return (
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
          backgroundImage: `url(${inv.splashImage || NO_PHOTO})`,
          backgroundSize: "cover",
          backgroundPosition: coverPhotoPosition(inv),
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
          {sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}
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
          {secondName && (
            <>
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
            </>
          )}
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
  );
}
