"use client";
import React from "react";
import { GuestGreeting, ParentsBlessing, type WelcomeHeaderProps } from "../WelcomeHeader";
import { inCoupleOrder } from "@/lib/couple-names";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { firstWord } from "../thread/names";
import { fitName } from "../thread/thread";
import { WHITE, boldColour } from "../bold";
import { BRICK, CREAM, SAFFRON, edgeImage, print } from "./prints";

/** The border along the top or the foot of a cloth. */
export const Edge = ({ ground, style }: { ground: string; style?: React.CSSProperties }) => (
  <div aria-hidden="true" style={{ height: 36, backgroundColor: ground, backgroundImage: edgeImage(ground), backgroundSize: "30px 36px", backgroundPosition: "center top", ...style }} />
);

/**
 * The cloth layout's opening screen: one capulana laid out whole. The couple
 * are in the medallion at its centre, their names on the strip where a
 * capulana carries its saying.
 */
export default function ClothWelcome({ inv, c, f, guest, hasParentsDisplay, welcomeText, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const [first, second] = inCoupleOrder(inv.groomName, inv.brideName, inv.nameOrder).map(firstWord);
  const ground = boldColour(c);
  const heading = `'${f.heading}', serif`;
  // "& " goes before the second name, on the same line.
  const size = Math.min(fitName(first, { room: 80, letter: 0.58, max: 17 }), fitName(`&.${second}`, { room: 80, letter: 0.58, max: 17 }));
  const invitation = [welcomeText, inv.eventTitle?.trim()].filter(Boolean).join(" ");
  return (
    <div className="own-bleed" style={{ textAlign: "center", overflow: "hidden" }}>
      <div style={{ ...print(1, ground), paddingTop: "4.75rem" }}>
        <div style={{ position: "relative", width: "min(88vw, 480px)", aspectRatio: "1", margin: "0 auto", padding: 11, boxSizing: "border-box", borderRadius: "50%", background: ground }}>
          <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: 10, borderRadius: "50%", background: SAFFRON }}>
            <div style={{ width: "100%", height: "100%", boxSizing: "border-box", padding: 12, borderRadius: "50%", background: BRICK }}>
              <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", borderRadius: "50%", background: CREAM, boxShadow: `0 0 0 5px ${CREAM}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {inv.splashImage
                  ? <img src={inv.splashImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />
                  : <span aria-hidden="true" style={{ fontFamily: heading, fontSize: "min(24vw, 8rem)", lineHeight: 1, color: ground }}>{first.charAt(0)}&{second.charAt(0)}</span>}
              </div>
            </div>
          </div>
        </div>
        <h1 style={{ position: "relative", margin: "-1.6rem 0 0", padding: "1.35rem 1rem 1.6rem", background: ground, color: WHITE, borderTop: `8px solid ${SAFFRON}`, fontFamily: heading, fontWeight: 400, fontSize: `min(${size}vw, 6rem)`, lineHeight: 1.04, letterSpacing: "-0.02em" }}>
          <span style={{ display: "block" }}>{first}</span>
          <span className="sr-only"> & </span>
          <span style={{ display: "block" }}><span aria-hidden="true" style={{ color: SAFFRON }}>& </span>{second}</span>
        </h1>
        <Edge ground={ground} />
      </div>
      <div style={{ maxWidth: 640, margin: "0 auto", boxSizing: "border-box", padding: "2rem 1.25rem 0.5rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.25rem" }}>
        <GuestGreeting guest={guest} c={c} f={f} onSeeDetails={onSeeDetails} />
        {hasParentsDisplay && <ParentsBlessing inv={inv} c={c} f={f} textColor={c.text} labelColor={c.primary} marginBottom="0" />}
        {invitation && <p style={{ margin: 0, fontSize: "1.15rem", lineHeight: 1.45, color: c.muted }}>{invitation}</p>}
        <p style={{ margin: 0, fontFamily: heading, fontSize: "clamp(1.6rem, 7vw, 2.4rem)", lineHeight: 1.15, color: c.primary }}>{formatDate(inv.eventDate || "")}</p>
      </div>
    </div>
  );
}
