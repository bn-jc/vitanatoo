"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType } from "@/lib/invitation-types";
import { firstWord } from "../thread/names";
import { fitName } from "../thread/thread";
import { WHITE, boldColour } from "../bold";
import { Edge } from "../cloth/ClothWelcome";
import { BRICK, CREAM, SAFFRON, print } from "../cloth/prints";

/** One capulana over the whole screen, as the two halves it parts into. */
function Cloth({ halves, i, ground }: { halves: [string, string]; i: number; ground: string }) {
  return halves.map((className, right) => (
    <div key={right} className={className} aria-hidden="true" style={{ position: "absolute", top: "-2%", bottom: "-2%", [right ? "right" : "left"]: "-1%", width: "51.2%", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, bottom: 0, [right ? "right" : "left"]: 0, width: "200%", ...print(i, ground), backgroundPosition: "center top", boxShadow: "inset 0 0 60px rgba(0,0,0,0.18)" }} />
    </div>
  ));
}

/**
 * The "wrap" cover (weddings): the invitation comes wrapped in two capulanas,
 * their names on the label. The guest's tap unfolds one, then the other.
 */
export default function WrapCover({ inv, c, f, addressee, partySize, firstName, secondName, handleOpenInvite, sanitizeText, formatDate, unfolding }: CoverProps & { unfolding: boolean }) {
  const [first, second] = [firstWord(firstName), firstWord(secondName)];
  const ground = boldColour(c);
  const heading = `'${f.heading}', serif`;
  // "& " goes before the second name, on the same line.
  const size = Math.min(fitName(first, { room: 70, letter: 0.58, max: 15.5 }), fitName(`&.${second}`, { room: 70, letter: 0.58, max: 15.5 }));
  return (
    <div
      data-testid="wrap-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", flexGrow: 1, boxSizing: "border-box", padding: "1.25rem 1rem calc(1.25rem + env(safe-area-inset-bottom, 0px))", display: "flex", alignItems: "center", justifyContent: "center", background: c.bg, cursor: "pointer", overflow: "hidden", textAlign: "center" }}
    >
      <Cloth i={3} ground={BRICK} halves={unfolding ? ["wrap-under wrap-left", "wrap-under wrap-right"] : ["", ""]} />
      <Cloth i={0} ground={ground} halves={unfolding ? ["wrap-left", "wrap-right"] : ["", ""]} />
      <div className={unfolding ? "wrap-label" : undefined} style={{ position: "relative", width: "min(92%, 460px)", background: ground, color: WHITE, border: `7px solid ${SAFFRON}`, boxShadow: `0 0 0 7px ${CREAM}, 0 10px 40px 6px rgba(0,0,0,0.3)`, boxSizing: "border-box", overflow: "hidden" }}>
        <Edge ground={ground} />
        <div style={{ padding: "min(3.4vh, 1.75rem) 1rem min(3.6vh, 2rem)", display: "flex", flexDirection: "column", alignItems: "center", gap: "min(2.2vh, 1.1rem)" }}>
          <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 500, lineHeight: 1.4 }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>
          <h1 style={{ margin: 0, fontFamily: heading, fontWeight: 400, fontSize: `min(${size}vw, 10.5vh, 4.6rem)`, lineHeight: 1.04, letterSpacing: "-0.02em" }}>
            <span style={{ display: "block" }}>{first}</span>
            <span className="sr-only"> & </span>
            <span style={{ display: "block" }}><span aria-hidden="true" style={{ color: SAFFRON }}>& </span>{second}</span>
          </h1>
          <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
          {addressee && <SplashAddressee name={addressee} f={{ ...f, heading: f.body }} labelColor={WHITE} nameColor={WHITE} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
          {partySize && <SplashPartySize text={partySize} f={f} c={{ ...c, primary: WHITE, text: WHITE }} />}
          <button type="button" className="splash-open-btn own-open-btn" style={{ background: SAFFRON, color: "#1B1A2E", borderRadius: 4, fontWeight: 700 }}>
            {sanitizeText(inv.splashButton, "Desdobrar")}
          </button>
        </div>
        <Edge ground={ground} style={{ transform: "scaleY(-1)" }} />
      </div>
    </div>
  );
}
