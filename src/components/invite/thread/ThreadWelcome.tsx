"use client";
import React from "react";
import { GuestGreeting, ParentsBlessing, type WelcomeHeaderProps } from "../WelcomeHeader";
import { inCoupleOrder } from "@/lib/couple-names";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { firstWord } from "./names";
import { TiedThread, fitName } from "./thread";

/**
 * The thread layout's opening screen: the names large, one to each side, and
 * the thread already tied between them, running off both edges of the screen.
 * The cover photo, when there is one, follows in full.
 */
export default function ThreadWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const [first, second] = inCoupleOrder(inv.groomName, inv.brideName, inv.nameOrder).map(firstWord);
  const size = Math.min(fitName(first), fitName(second));
  const name: React.CSSProperties = { display: "block", fontFamily: `'${f.heading}', serif`, fontSize: `min(${size}vw, 8.5rem)`, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.03em", color: c.text, whiteSpace: "nowrap" };
  const invitation = [welcomeText, inv.eventTitle?.trim()].filter(Boolean).join(" ");
  return (
    <div className="thread-welcome" style={{ width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: "2rem", padding: "5.5rem 1.5rem 1rem", textAlign: "center" }}>
      <GuestGreeting guest={guest} c={c} f={f} onSeeDetails={onSeeDetails} />
      {hasParentsDisplay && <ParentsBlessing inv={inv} c={c} f={f} textColor={c.text} labelColor={c.primary} marginBottom="0" />}
      {invitation && <p style={{ margin: 0, fontSize: "1.1rem", lineHeight: 1.4, color: c.muted }}>{invitation}</p>}

      <h1 style={{ width: "100%", maxWidth: 760, margin: 0 }}>
        <span style={{ ...name, textAlign: "left" }}>{first}</span>
        <span className="sr-only"> & </span>
        <TiedThread color={c.primary} strokeWidth={3} ends filled style={{ width: "min(62vw, 380px)", margin: "0.25rem auto -0.5rem" }} />
        <span style={{ ...name, textAlign: "right" }}>{second}</span>
      </h1>

      <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, lineHeight: 1.6, color: c.text }}>
        {formatDate(inv.eventDate || "")}
        {inv.location && <><br /><span style={{ fontWeight: 400, color: c.muted }}>{inv.location}</span></>}
      </p>

      {inv.splashImage && (
        <img src={inv.splashImage} alt="" style={{ width: "100%", maxWidth: 520, aspectRatio: "4 / 5", objectFit: "cover", objectPosition: coverPhotoPosition(inv), borderRadius: "clamp(2.5rem, 13vw, 5rem)" }} />
      )}
    </div>
  );
}
