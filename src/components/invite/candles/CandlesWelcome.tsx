"use client";
import React from "react";
import { GuestGreeting, type WelcomeHeaderProps } from "../WelcomeHeader";
import { honoreeName, isHonoreeAge } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { AgeCandles, Drip, iceColour } from "./cake";

/** The photo's own shape, large; the page's other shapes are for small pairs of photos. */
const RADIUS: Record<string, string> = { circle: "50%", arch: "50% 50% 1rem 1rem / 40% 40% 1rem 1rem", square: "1rem", polaroid: "0.5rem", squircle: "28%" };

/**
 * The candles layout's opening screen: the name on icing that covers the top of
 * the page and drips over the rest, the photo set in it, and the age as number
 * candles. Without a photo the candles take its place on the icing.
 */
export default function CandlesWelcome({ inv, c, f, guest, formatDate, onSeeDetails }: WelcomeHeaderProps) {
  const ice = iceColour(c);
  const name = inv.eventTitle?.trim() || honoreeName(inv);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const photo = inv.splashImage;
  // The guest has just blown them out on the cover: they stay out.
  const out = inv.showSplash !== false && inv.splashStyle === "candle";
  const years = age === null ? "" : age === 1 ? "ano" : "anos";
  return (
    <div className="candles-welcome" style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <div className="own-bleed" style={{ background: ice, color: "#FFFFFF", padding: `5.5rem 1.5rem ${photo ? "9rem" : "0"}`, display: "flex", flexDirection: "column", alignItems: "center", gap: "1.25rem" }}>
        <GuestGreeting guest={guest} c={c} f={f} onImage onSeeDetails={onSeeDetails} />
        <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: `'${f.heading}', sans-serif`, fontSize: `min(${fitName(name, { letter: 0.6, max: 26 })}vw, 10rem)`, fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.045em", textWrap: "balance" }}>{name}</h1>
        <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 500, lineHeight: 1.5 }}>
          {/* The candles say it to whoever sees them. */}
          {age !== null && <span className="sr-only">Faz {age} {years}, </span>}
          {formatDate(inv.eventDate || "")}
        </p>
        {!photo && <AgeCandles age={age} out={out} fill="#FFFFFF" stripe={c.accent ?? "#F9DCE3"} style={{ height: "min(50vw, 230px)", marginTop: "0.5rem", marginBottom: -2, color: "#FFFFFF" }} />}
      </div>
      <Drip colour={ice} className="own-bleed" />

      {photo && (
        <>
          <img src={photo} alt="" className={inv.photoShape === "heart" ? "shape-heart" : undefined} style={{ position: "relative", marginTop: "-10.5rem", width: "min(70vw, 340px)", aspectRatio: "1", objectFit: "cover", objectPosition: coverPhotoPosition(inv), ...(inv.photoShape === "heart" ? { clipPath: "url(#heart-clip-path)" } : { borderRadius: RADIUS[inv.photoShape ?? "squircle"] ?? "28%", border: `8px solid ${c.bg}` }) }} />
          {age !== null && <AgeCandles age={age} out={out} fill={ice} stripe={c.accent ?? "#F9DCE3"} style={{ height: 170, margin: "1.5rem 0 1rem", color: c.muted }} />}
        </>
      )}
    </div>
  );
}
