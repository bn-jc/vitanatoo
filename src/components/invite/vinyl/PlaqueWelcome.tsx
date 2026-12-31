"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { closeUp, coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { WHITE, boldColour } from "../bold";
import { Disc, GOLD, INK } from "./Disc";

/**
 * The vinyl layout's opening screen: the gold disc itself, framed as an award,
 * with the engraved plate saying who it's for and why.
 */
export default function PlaqueWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const heading = `'${f.heading}', sans-serif`;
  const photo = inv.splashImage;
  return (
    <div className="own-bleed" style={{ background: boldColour(c), color: WHITE, textAlign: "center", padding: "5.25rem 1rem 2.25rem", overflow: "hidden" }}>
      <div style={{ width: "100%", maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.4rem" }}>
        <GuestGreeting guest={guest} c={c} f={{ ...f, heading: f.body }} onImage onSeeDetails={onSeeDetails} />
        <div style={{ width: "100%", boxSizing: "border-box", padding: "1.5rem 1.1rem 1.3rem", background: INK, border: `10px solid ${GOLD}`, boxShadow: "inset 0 0 0 3px rgba(0,0,0,0.5), 0 14px 30px rgba(0,0,0,0.28)", outline: "2px solid #A97A17", outlineOffset: -12 }}>
          {/* The portrait is pressed into the record: closer than on the cover, and all in gold. */}
          <Disc label={0.6} hole={false} labelColour={photo ? "#F0C75A" : boldColour(c)} style={{ width: "min(68vw, 370px)", margin: "0 auto" }}>
            {!photo && <span aria-hidden="true" style={{ fontFamily: heading, fontSize: "min(20vw, 7rem)", lineHeight: 1, color: GOLD }}>{age ?? name.charAt(0)}</span>}
            {photo && <img data-testid="pressed" src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv), ...closeUp(inv), filter: "grayscale(1) contrast(0.95) brightness(1.65)", mixBlendMode: "multiply" }} />}
          </Disc>
          {/* The plate, on its four screws. */}
          <div style={{ position: "relative", marginTop: "1.3rem", padding: "1rem 1.4rem 1.1rem", background: `linear-gradient(105deg, #F3D477, ${GOLD} 45%, #F6DD90 60%, #D3A02E)`, color: INK }}>
            {[["left", "top"], ["right", "top"], ["left", "bottom"], ["right", "bottom"]].map(([x, y]) => <span key={x + y} aria-hidden="true" style={{ position: "absolute", [x]: 7, [y]: 7, width: 7, height: 7, borderRadius: "50%", background: "#7A5510" }} />)}
            <p style={{ margin: 0, fontSize: "1.02rem", fontWeight: 600, lineHeight: 1.4 }}>Disco de Ouro para</p>
            <h1 style={{ margin: "0.15rem 0 0.2rem", fontFamily: heading, fontWeight: 400, fontSize: `min(${fitName(name, { room: 66, letter: 0.6, max: name.length > 16 ? 9.5 : 13 })}vw, 4rem)`, lineHeight: 1.08, textWrap: "balance" }}>{name}</h1>
            <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, lineHeight: 1.35 }}>{age === null ? "por uma vida de sucessos" : `por ${age} ${age === 1 ? "ano" : "anos"} de sucessos`}</p>
          </div>
        </div>
        <p style={{ margin: 0, fontFamily: heading, fontSize: "clamp(1.45rem, 6.4vw, 2.2rem)", lineHeight: 1.2 }}>{formatDate(inv.eventDate || "")}</p>
      </div>
    </div>
  );
}
