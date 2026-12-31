"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { buildMonthGrid } from "@/lib/invite-calendar";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { Burst, INK, Panel, SpeedLines, spotColour, tone } from "./manga";

/**
 * The panels layout's opening screen: the first page of a manga. The title, the
 * photo in a slanted frame with the age shouted over its corner, and the date
 * across the two frames below.
 */
export default function PanelsWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const spot = spotColour(c);
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const photo = inv.splashImage;
  const grid = buildMonthGrid(inv.eventDate || "");
  const heading = { fontFamily: `'${f.heading}', sans-serif`, fontWeight: 400 } as const;
  const shout = age !== null && (
    <>
      <span style={{ ...heading, display: "block", fontSize: photo ? `min(${age > 99 ? 9.5 : 13}vw, ${age > 99 ? 4 : 5.4}rem)` : age > 99 ? "min(16vw, 6.5rem)" : "min(22vw, 8rem)", lineHeight: 0.95, letterSpacing: "-0.04em" }}>{age}</span>
      <span style={{ display: "block", fontSize: "min(4.4vw, 1.4rem)", fontWeight: 800, lineHeight: 1.1 }}>{age === 1 ? "ano" : "anos"}</span>
    </>
  );

  return (
    <div className="panels-welcome" style={{ width: "100%", maxWidth: 760, margin: "0 auto", boxSizing: "border-box", padding: "5.25rem 0.9rem 0", display: "flex", flexDirection: "column", gap: "0.9rem", textAlign: "center" }}>
      <GuestGreeting guest={guest} c={c} f={{ ...f, heading: f.body }} onSeeDetails={onSeeDetails} />
      <h1 style={{ ...heading, margin: 0, fontSize: `min(${fitName(name, { letter: 0.74, max: 25 })}vw, 9.5rem)`, lineHeight: 1, letterSpacing: "-0.03em", textWrap: "balance", color: c.text }}>{name}</h1>

      <div style={{ position: "relative" }}>
        <Panel shape="polygon(0 0, 100% 0, 100% 91%, 0 100%)" line={c.text} bg="#FFFFFF" style={{ aspectRatio: photo ? "10 / 11" : "5 / 4" }} inner={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          {photo
            ? <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />
            : <><SpeedLines colour={INK} /><Burst fill={spot} line={INK} size="min(62vw, 420px)" style={{ color: INK }}>{shout || <span style={{ ...heading, fontSize: "min(9vw, 3.4rem)", lineHeight: 1 }}>É festa!</span>}</Burst></>}
        </Panel>
        {photo && shout && <Burst fill={spot} line={INK} size="min(38vw, 260px)" style={{ position: "absolute", zIndex: 1, right: "-0.35rem", bottom: "-1.6rem", transform: "rotate(7deg)", color: INK }}>{shout}</Burst>}
      </div>

      {grid ? (
        <div style={{ display: "flex", height: "min(33vw, 210px)", margin: "-0.4rem 0 0" }}>
          <span className="sr-only">{formatDate(inv.eventDate || "")}</span>
          <Panel shape="polygon(0 0, 100% 0, 84% 100%, 0 100%)" line={c.text} bg={c.bg} style={{ width: "50%", height: "100%" }} inner={{ display: "flex", alignItems: "center", justifyContent: "center", ...tone(`${c.text}38`) }}>
            <span aria-hidden="true" style={{ ...heading, paddingRight: "10%", fontSize: "min(23vw, 9rem)", lineHeight: 1, letterSpacing: "-0.05em", color: c.text }}>{grid.day}</span>
          </Panel>
          <Panel shape="polygon(16% 0, 100% 0, 100% 100%, 0 100%)" line={c.text} bg={c.text} style={{ flex: 1, height: "100%", marginLeft: "calc(-8% + 0.35rem)" }} inner={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", paddingBottom: "min(6vw, 2.4rem)", paddingLeft: "6%", color: c.bg }}>
            <span aria-hidden="true" style={{ ...heading, fontSize: `min(${grid.monthName.length > 7 ? 5.8 : 7}vw, 2.9rem)`, lineHeight: 1.1, letterSpacing: "-0.02em" }}>{grid.monthName}</span>
            <span aria-hidden="true" style={{ fontSize: "min(5vw, 1.6rem)", fontWeight: 700, lineHeight: 1.2 }}>{grid.year}</span>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}
