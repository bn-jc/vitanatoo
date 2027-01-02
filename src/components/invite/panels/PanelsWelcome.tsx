"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { buildMonthGrid } from "@/lib/invite-calendar";
import { closeUp, coverPhotoPosition } from "@/lib/cover-focus";
import { heroMessage } from "../InviteHero";
import { fitName } from "../thread/thread";
import { INK, Panel, SpeedLines, spotColour, tone } from "./manga";

/**
 * The panels layout's opening screen: the page after the cover. Never the cover
 * again: a close-up of the same photo with the name on it, what they say, and
 * the age shouted across the frame below. The calendar follows, so the date
 * only has frames of its own when there's none.
 */
export default function PanelsWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const spot = spotColour(c);
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const photo = inv.splashImage;
  const grid = inv.dateStyle === "calendar" ? null : buildMonthGrid(inv.eventDate || "");
  const heading = { fontFamily: `'${f.heading}', sans-serif`, fontWeight: 400 } as const;

  return (
    <div className="panels-welcome" style={{ width: "100%", maxWidth: 668, margin: "0 auto", boxSizing: "border-box", padding: "5.25rem 0.9rem 0", display: "flex", flexDirection: "column", textAlign: "center" }}>
      <GuestGreeting guest={guest} c={c} f={{ ...f, heading: f.body }} onSeeDetails={onSeeDetails} />
      {photo && (
        <Panel shape="polygon(0 0, 100% 0, 100% 100%, 0 86%)" line={c.text} bg="#FFFFFF" style={{ aspectRatio: "10 / 6.4" }}>
          <img src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv), ...closeUp(inv) }} />
        </Panel>
      )}
      <h1 style={{ ...heading, position: "relative", alignSelf: photo ? "flex-start" : "center", maxWidth: "100%", boxSizing: "border-box", margin: photo ? "-1.6rem 0 0" : "0 0 1rem", padding: "0.45rem 1.1rem 0.6rem", background: c.text, color: c.bg, fontSize: `min(${fitName(name, { room: 76, letter: 0.74, max: 12 })}vw, 4rem)`, lineHeight: 1.05, letterSpacing: "-0.03em", textWrap: "balance" }}>{name}</h1>
      <p className="manga-bubble" style={{ whiteSpace: "pre-line", fontSize: "1.1rem" }}>{heroMessage(inv, guest, c)}</p>

      {(age !== null || !photo) && (
        <Panel shape="polygon(0 0, 100% 9%, 100% 100%, 0 100%)" line={c.text} bg={spot} style={{ aspectRatio: "10 / 5.6" }} inner={{ display: "flex", alignItems: "center", justifyContent: "center", color: INK }}>
          <SpeedLines colour={INK} />
          {age === null
            ? <span style={{ ...heading, position: "relative", fontSize: "min(14vw, 6rem)", lineHeight: 1 }}>É festa!</span>
            : (
              <span style={{ position: "relative", display: "flex", alignItems: "baseline", gap: "0.35em", ...heading }}>
                <span style={{ fontSize: `min(${age > 99 ? 24 : 33}vw, ${age > 99 ? 10 : 13}rem)`, lineHeight: 1, letterSpacing: "-0.05em" }}>{age}</span>
                <span style={{ fontSize: "min(8vw, 3.4rem)", lineHeight: 1 }}>{age === 1 ? "ano!" : "anos!"}</span>
              </span>
            )}
        </Panel>
      )}

      {grid && (
        <div style={{ display: "flex", height: "min(33vw, 210px)", margin: "0.5rem 0 0" }}>
          <span className="sr-only">{formatDate(inv.eventDate || "")}</span>
          <Panel shape="polygon(0 0, 100% 0, 84% 100%, 0 100%)" line={c.text} bg={c.bg} style={{ width: "50%", height: "100%" }} inner={{ display: "flex", alignItems: "center", justifyContent: "center", ...tone(`${c.text}38`) }}>
            <span aria-hidden="true" style={{ ...heading, paddingRight: "10%", fontSize: "min(23vw, 9rem)", lineHeight: 1, letterSpacing: "-0.05em", color: c.text }}>{grid.day}</span>
          </Panel>
          <Panel shape="polygon(16% 0, 100% 0, 100% 100%, 0 100%)" line={c.text} bg={c.text} style={{ flex: 1, height: "100%", marginLeft: "calc(-8% + 0.35rem)" }} inner={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", paddingBottom: "min(6vw, 2.4rem)", paddingLeft: "6%", color: c.bg }}>
            <span aria-hidden="true" style={{ ...heading, fontSize: `min(${grid.monthName.length > 7 ? 5.8 : 7}vw, 2.9rem)`, lineHeight: 1.1, letterSpacing: "-0.02em" }}>{grid.monthName}</span>
            <span aria-hidden="true" style={{ fontSize: "min(5vw, 1.6rem)", fontWeight: 700, lineHeight: 1.2 }}>{grid.year}</span>
          </Panel>
        </div>
      )}
    </div>
  );
}
