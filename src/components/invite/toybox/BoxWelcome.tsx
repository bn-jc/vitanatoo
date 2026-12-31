"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { buildMonthGrid } from "@/lib/invite-calendar";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { Bag, Glasses, Shoes, Ties, WHITE, boxColour } from "./doll";

/** A hollow in the tray, with what it holds. */
function Hollow({ area, children, style }: { area: string; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ gridArea: area, position: "relative", minWidth: 0, boxSizing: "border-box", padding: "0.9rem", borderRadius: "1.5rem", background: "rgba(0,0,0,0.13)", boxShadow: "inset 0 4px 0 rgba(0,0,0,0.13), 0 2px 0 rgba(255,255,255,0.28)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", ...style }}>
      {children}
    </div>
  );
}

/**
 * The toybox layout's opening screen: the tray inside the box, with what comes
 * in it. Her photo is in the hand mirror; the age, the day and the place each
 * have their hollow among the shoes, the bag and the glasses.
 */
export default function BoxWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const grid = buildMonthGrid(inv.eventDate || "");
  const heading = `'${f.heading}', serif`;
  const photo = inv.splashImage;
  return (
    <div className="own-bleed" style={{ background: boxColour(c), color: WHITE, textAlign: "center", padding: "5.25rem 0.9rem 2.5rem", overflow: "hidden" }}>
      <div style={{ width: "100%", maxWidth: 640, margin: "0 auto", display: "flex", flexDirection: "column", gap: "1.1rem" }}>
        <GuestGreeting guest={guest} c={c} f={{ ...f, heading: f.body }} onImage onSeeDetails={onSeeDetails} />
        <h1 style={{ margin: 0, fontFamily: heading, fontWeight: 400, fontSize: `min(${fitName(name, { letter: 0.62, max: name.length > 16 ? 12 : 17 })}vw, 6rem)`, lineHeight: 1.05, textWrap: "balance" }}>{name}</h1>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "0.7rem", gridTemplateAreas: '"m m m m a a" "m m m m s s" "d d d b b b" "g g p p p p"' }}>
          <Hollow area="m" style={{ padding: "1.1rem 0.9rem 0" }}>
            {/* The hand mirror, its handle running into the edge of the tray. */}
            <div style={{ width: "88%", aspectRatio: "0.84", boxSizing: "border-box", padding: "4.5%", borderRadius: "50%", background: WHITE }}>
              <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", borderRadius: "50%", background: "linear-gradient(135deg, #FFE4EE 0 46%, #FFF7FA 46% 58%, #FFE4EE 58%)" }}>
                {photo && <img src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />}
              </div>
            </div>
            <span aria-hidden="true" style={{ width: "13%", height: "min(17vw, 6.5rem)", marginTop: -4, background: WHITE, borderRadius: "0 0 0.5rem 0.5rem" }} />
          </Hollow>
          <Hollow area="a">
            {age === null ? <Glasses style={{ width: "100%" }} /> : (
              <>
                <span style={{ fontFamily: heading, fontSize: `min(${age > 99 ? 11 : age > 9 ? 15 : 19}vw, ${age > 99 ? 4.6 : age > 9 ? 6.2 : 7.5}rem)`, lineHeight: 0.95 }}>{age}</span>
                <span style={{ fontSize: "min(4.8vw, 1.6rem)", fontWeight: 700, lineHeight: 1.1 }}>{age === 1 ? "ano" : "anos"}</span>
              </>
            )}
          </Hollow>
          <Hollow area="s"><Ties /><Shoes style={{ width: "88%" }} /></Hollow>
          <Hollow area="d" style={{ minHeight: "7.5rem" }}>
            {grid ? (
              <>
                <span className="sr-only">{formatDate(inv.eventDate || "")}</span>
                <span aria-hidden="true" style={{ fontFamily: heading, fontSize: "min(15vw, 6rem)", lineHeight: 0.95 }}>{grid.day}</span>
                <span aria-hidden="true" style={{ fontSize: "min(4.6vw, 1.5rem)", fontWeight: 700, lineHeight: 1.2 }}>de {grid.monthName.toLowerCase()}</span>
              </>
            ) : <Bag style={{ width: "72%" }} />}
          </Hollow>
          <Hollow area="b"><Ties /><Bag style={{ width: "66%", maxWidth: 170 }} /></Hollow>
          <Hollow area="g"><Glasses style={{ width: "100%", maxWidth: 150 }} /></Hollow>
          <Hollow area="p" style={{ minHeight: "4.6rem" }}>
            <span style={{ fontSize: "min(5vw, 1.6rem)", fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere", textWrap: "balance" }}>{inv.location?.trim() || "É dia de festa!"}</span>
          </Hollow>
        </div>
      </div>
    </div>
  );
}
