"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType, isHonoreeAge } from "@/lib/invitation-types";
import { AgeCandles, Drip, iceColour } from "../candles/cake";
import { fitName } from "../thread/thread";

/**
 * The "candle" cover (birthdays): the name over a cake that fills the bottom of
 * the screen, the age standing on it as lit number candles. The guest blows them out
 * to open.
 */
export default function CandleCover({ inv, c, f, addressee, partySize, firstName, handleOpenInvite, sanitizeText, formatDate, blowing }: CoverProps & { blowing: boolean }) {
  const ice = iceColour(c);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const name = inv.eventTitle?.trim() || firstName;
  return (
    <div
      data-testid="candle-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", display: "flex", flexDirection: "column", alignItems: "center", background: ice, color: "#FFFFFF", textAlign: "center", cursor: "pointer" }}
    >
      <div style={{ flex: 1, width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "clamp(1.25rem, 6vh, 4rem) 1.25rem 0" }}>
        <p style={{ margin: 0, fontSize: "1.05rem", lineHeight: 1.4 }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>
        <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: `'${f.heading}', sans-serif`, fontSize: `min(${fitName(name, { letter: 0.6, max: 26 })}vw, 17vh, 10rem)`, fontWeight: 800, lineHeight: 0.95, letterSpacing: "-0.045em", textWrap: "balance" }}>
          {name}
          {age !== null && <span className="sr-only">, {age} {age === 1 ? "ano" : "anos"}</span>}
        </h1>
        <AgeCandles age={age} fill="#FFFFFF" stripe={c.primary === ice ? c.accent ?? "#F9DCE3" : "#F9DCE3"} blown={blowing} style={{ height: `min(${addressee ? 19 : 34}vh, 58vw, 300px)`, maxWidth: "82vw", color: "#FFFFFF" }} />
      </div>

      {/* The cake: icing over sponge, as wide as the screen. */}
      <div style={{ position: "relative", width: "100%", background: c.accent ?? c.card, color: c.text }}>
        <div aria-hidden="true" style={{ height: 14, background: "#FFFFFF" }} />
        <Drip colour="#FFFFFF" style={{ position: "absolute", top: 14, left: 0, right: 0 }} />
        <div style={{ position: "relative", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem", padding: "3.4rem 1.25rem calc(clamp(1.25rem, 5vh, 3rem) + env(safe-area-inset-bottom, 0px))" }}>
          <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
          {addressee && <SplashAddressee name={addressee} f={f} labelColor={c.text} nameColor={c.text} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
          {partySize && <SplashPartySize text={partySize} f={f} c={c} />}
          <button type="button" className="splash-open-btn own-open-btn" style={{ marginTop: "0.4rem", background: c.primary, color: c.onFill ?? "#FFFFFF" }}>
            {sanitizeText(inv.splashButton, "Soprar e abrir")}
          </button>
        </div>
      </div>
    </div>
  );
}
