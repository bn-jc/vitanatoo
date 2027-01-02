"use client";
import { motion } from "framer-motion";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";
import { firstWord } from "../thread/names";
import { TiedThread, fitName } from "../thread/thread";

/**
 * The "knot" cover (weddings): the names on either side of a loose thread that
 * runs off both edges of the screen. The guest ties it ("dar o nó") and it
 * pulls into a heart between them.
 */
export default function KnotCover({ inv, c, f, addressee, partySize, firstName, secondName, handleOpenInvite, sanitizeText, formatDate, tying }: CoverProps & { tying: boolean }) {
  const [first, second] = [firstWord(firstName), firstWord(secondName)];
  const size = Math.min(fitName(first), fitName(second));
  const name: React.CSSProperties = { display: "block", fontFamily: `'${f.heading}', serif`, fontSize: `min(${size}vw, 14vh, 8.5rem)`, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.03em", color: c.text, whiteSpace: "nowrap" };
  return (
    <div
      data-testid="knot-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", maxWidth: 760, minHeight: "100%", boxSizing: "border-box", padding: "clamp(1.25rem, 5vh, 3.5rem) 1.5rem calc(clamp(1.25rem, 5vh, 3.5rem) + env(safe-area-inset-bottom, 0px))", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", gap: "clamp(0.75rem, 3vh, 2rem)", textAlign: "center", cursor: "pointer" }}
    >
      <p style={{ margin: 0, fontSize: "1.05rem", lineHeight: 1.4, color: c.muted }}>
        {sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}
      </p>

      <h1 style={{ width: "100%", margin: 0 }}>
        <motion.span style={{ ...name, textAlign: "left" }} animate={{ x: tying ? 10 : 0 }} transition={{ duration: 0.9, ease: [0.65, 0, 0.2, 1] }}>{first}</motion.span>
        <span className="sr-only"> & </span>
        <TiedThread color={c.primary} strokeWidth={3.5} ends tying={tying} style={{ width: `min(78vw, ${addressee ? 34 : 48}vh, 440px)`, margin: "0.4rem auto 0" }} />
        <motion.span style={{ ...name, textAlign: "right" }} animate={{ x: tying ? -10 : 0 }} transition={{ duration: 0.9, ease: [0.65, 0, 0.2, 1] }}>{second}</motion.span>
      </h1>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.8rem", width: "100%" }}>
        <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, lineHeight: 1.4, color: c.text }}>{formatDate(inv.eventDate || "")}</p>
        {addressee && <SplashAddressee name={addressee} f={f} labelColor={c.muted} nameColor={c.primary} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
        {partySize && <SplashPartySize text={partySize} f={f} c={c} />}
        <button type="button" className="splash-open-btn own-open-btn" style={{ marginTop: "0.6rem", background: c.primary, color: c.onFill ?? "#FFFFFF" }}>
          {sanitizeText(inv.splashButton, "Dar o nó")}
        </button>
      </div>
    </div>
  );
}
