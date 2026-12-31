"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { closeUp, coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { WHITE } from "../bold";
import { Animal, EARTH, Giraffe, Plank, SUN, Savanna, WOOD } from "./Safari";

/**
 * The trail layout's opening screen: the savanna at sunset. The photo is in the
 * sun, and the signpost by the trail says the age and the day.
 */
export default function TrailWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const day = formatDate(inv.eventDate || "");
  return (
    <div className="own-bleed" style={{ color: WHITE, textAlign: "center", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0 }}><Savanna c={c} /></div>
      <div style={{ position: "relative", width: "100%", maxWidth: 640, boxSizing: "border-box", margin: "0 auto", padding: "5.25rem 1rem 2.25rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.1rem" }}>
        <GuestGreeting guest={guest} c={c} f={{ ...f, heading: f.body }} onImage onSeeDetails={onSeeDetails} />
        <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: `'${f.heading}', sans-serif`, fontWeight: 400, fontSize: `min(${fitName(name, { letter: 0.82, max: name.length > 16 ? 9.5 : 15 })}vw, 5.5rem)`, lineHeight: 1.12, textWrap: "balance" }}>{name}</h1>
        <div style={{ position: "relative", width: "min(70vw, 400px)", marginRight: "min(9vw, 40px)" }}>
          <div style={{ position: "relative", aspectRatio: "1", borderRadius: "50%", background: SUN, overflow: "hidden", boxShadow: `0 0 0 10px ${SUN}` }}>
          {!inv.splashImage && <Animal index={2} style={{ position: "absolute", inset: "14%", width: "72%" }} />}
          {inv.splashImage && <img src={inv.splashImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv), ...closeUp(inv) }} />}
          </div>
          <Giraffe style={{ position: "absolute", width: "39%", right: "-24%", bottom: "-31%" }} />
        </div>
        {/* The post, with its foot in the ground. */}
        <div style={{ position: "relative", width: "min(80%, 330px)", marginTop: "-1.4rem", paddingBottom: "2.6rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <span aria-hidden="true" style={{ position: "absolute", left: "calc(50% - 9px)", top: "-0.7rem", bottom: 0, width: 18, background: WOOD, boxShadow: "inset -6px 0 0 rgba(0,0,0,0.2)" }} />
          {age !== null && <Plank left style={{ width: "72%", fontSize: "1.45rem" }}>{age} {age === 1 ? "ano" : "anos"}</Plank>}
          {day && <Plank style={{ width: "88%", alignSelf: "flex-end" }}>{day}</Plank>}
          {age === null && !day && <Plank>É dia de festa!</Plank>}
        </div>
      </div>
      <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 10, background: EARTH }} />
    </div>
  );
}
