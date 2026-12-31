"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import Supporters from "./Supporters";
import { Shirt, Sticker, WHITE, grass, shirtColour } from "./football";

/**
 * The pitch layout's opening screen: the centre circle, with the shirt laid out
 * on it, the name and the age on its back. The photo is the first sticker of
 * the album, over the halfway line. The supporters' are at the rail below, their capulanas hung over it.
 */
export default function PitchWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const photo = inv.splashImage;
  const line = `5px solid ${WHITE}`;
  return (
    <div className="own-bleed">
    <div style={{ ...grass(), color: WHITE, textAlign: "center", overflow: "hidden", padding: `5.25rem 1.25rem calc(${photo ? "2.5rem" : "3.25rem"} + 112px)`, display: "flex", flexDirection: "column", alignItems: "center", gap: "1.35rem" }}>
      <GuestGreeting guest={guest} c={c} f={{ ...f, heading: f.body }} onImage onSeeDetails={onSeeDetails} />
      <h1 className="sr-only">{name}{age !== null && `, ${age} ${age === 1 ? "ano" : "anos"}`}</h1>
      <div className="pitch-opening">
      <div className="pitch-shirt" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.35rem", width: "100%" }}>
      <div style={{ position: "relative", width: "100%", display: "flex", justifyContent: "center" }}>
        <div aria-hidden="true" style={{ position: "absolute", left: "50%", top: "50%", width: "min(94vw, 540px)", aspectRatio: "1", transform: "translate(-50%, -50%)", boxSizing: "border-box", border: line, borderRadius: "50%" }} />
        <div aria-hidden="true" style={{ position: "absolute", left: "-50vw", right: "-50vw", top: "50%", borderTop: line }} />
        <Shirt name={name} number={age} colour={shirtColour(c)} font={f.heading} style={{ width: "min(76vw, 420px)" }} />
      </div>
      {/* On the shirt it's only a number; the title above says it to a screen reader. */}
      {age !== null && <p aria-hidden="true" data-testid="turns" style={{ margin: "min(4vw, 1.75rem) 0 -0.75rem", fontSize: "1.3rem", fontWeight: 700, lineHeight: 1.2 }}>Faz {age} {age === 1 ? "ano" : "anos"}</p>}
      <p style={{ margin: age === null ? "min(4vw, 1.75rem) 0 0" : 0, fontFamily: `'${f.heading}', sans-serif`, fontSize: "clamp(2rem, 9.4vw, 3.2rem)", fontWeight: 800, lineHeight: 1, textWrap: "balance" }}>{formatDate(inv.eventDate || "")}</p>
      {inv.location && <p style={{ margin: "-0.9rem 0 0", fontSize: "1.2rem", fontWeight: 600, lineHeight: 1.35 }}>{inv.location}</p>}
      </div>
      {photo && (
        <Sticker star label={name} colour={shirtColour(c)} body={f.body} heading={f.heading} style={{ position: "relative", maxWidth: 400, transform: "rotate(-2deg)", marginTop: "0.6rem" }}>
          <img src={photo} alt="" style={{ display: "block", width: "100%", aspectRatio: "4 / 5", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />
        </Sticker>
      )}
      </div>
    </div>
    <Supporters team={shirtColour(c)} />
    </div>
  );
}
