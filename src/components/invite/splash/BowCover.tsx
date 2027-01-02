"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType, isHonoreeAge } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { Bow, PLUM, WHITE, boxColour, plastic, satin } from "../toybox/doll";

/**
 * The "bow" cover (birthdays): a toy box with her in its window, tied with
 * ribbon. The guest's tap pulls the bow: the ribbon runs off and the front of
 * the box swings open.
 */
export default function BowCover({ inv, c, f, addressee, partySize, firstName, handleOpenInvite, sanitizeText, formatDate, untying }: CoverProps & { untying: boolean }) {
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const name = inv.eventTitle?.trim() || firstName;
  const heading = `'${f.heading}', serif`;
  return (
    <div
      data-testid="bow-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", flexGrow: 1, display: "flex", background: c.bg, cursor: "pointer", overflow: "hidden", perspective: 1400 }}
    >
      <div className={untying ? "box-front box-open" : "box-front"} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", background: boxColour(c), color: WHITE, textAlign: "center" }}>
        {/* The slot it hangs from in a shop. */}
        <span aria-hidden="true" style={{ flexShrink: 0, width: 74, height: 15, marginTop: "clamp(0.7rem, 2.4vh, 1.5rem)", borderRadius: 15, background: "rgba(0,0,0,0.26)" }} />
        <p style={{ margin: 0, padding: "clamp(0.5rem, 1.8vh, 1.1rem) 1.25rem clamp(0.6rem, 2vh, 1.25rem)", fontSize: "1.1rem", fontWeight: 600, lineHeight: 1.4 }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>

        <div style={{ position: "relative", flex: "1 1 auto", minHeight: addressee ? 130 : "min(190px, 34vh)", width: "min(84%, 56vh, 560px)" }}>
          <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: "min(38vw, 25vh, 240px) min(38vw, 25vh, 240px) 0 0", background: plastic(c), boxShadow: `0 0 0 6px ${WHITE}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {inv.splashImage
              ? <img src={inv.splashImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />
              : <span aria-hidden="true" style={{ fontFamily: heading, fontSize: "min(46vw, 26vh)", lineHeight: 1, color: boxColour(c), paddingBottom: "6%" }}>{name.charAt(0)}</span>}
            {/* The window's plastic. */}
            <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(115deg, transparent 12%, rgba(255,255,255,0.42) 12% 19%, transparent 19% 23%, rgba(255,255,255,0.3) 23% 25.5%, transparent 25.5%)" }} />
          </div>
          {age !== null && (
            <div aria-hidden="true" style={{ position: "absolute", top: "-1.5%", right: "-5%", width: "min(25vw, 16vh, 128px)", aspectRatio: "1", borderRadius: "50%", background: WHITE, color: PLUM, transform: "rotate(9deg)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: heading, fontSize: `min(${age > 99 ? 9 : 12.5}vw, ${age > 99 ? 5.6 : 7.8}vh, ${age > 99 ? 2.9 : 4}rem)`, lineHeight: 0.95 }}>{age}</span>
              <span style={{ fontSize: "min(4vw, 2.3vh, 1.1rem)", fontWeight: 700, lineHeight: 1 }}>{age === 1 ? "ano" : "anos"}</span>
            </div>
          )}
        </div>

        <div aria-hidden="true" style={{ position: "relative", zIndex: 1, flexShrink: 0, width: "100%", height: 24 }}>
          {(["left", "right"] as const).map((side) => (
            <span key={side} className={untying ? `ribbon-${side}` : undefined} style={{ position: "absolute", [side]: 0, top: 0, width: "50.2%", height: "100%", background: `linear-gradient(180deg, ${WHITE} 0 72%, ${satin(c)} 72%)` }} />
          ))}
          <Bow fold={satin(c)} className={untying ? "bow-off" : undefined} style={{ position: "absolute", left: "50%", top: "calc(12px - min(6.6vw, 5.3vh, 48px))", width: "min(36vw, 22vh, 200px)", marginLeft: "calc(min(36vw, 22vh, 200px) / -2)" }} />
        </div>

        <div style={{ width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem", padding: `min(${addressee ? 6.5 : 8}vh, 4rem) 1.25rem calc(clamp(1rem, 4vh, 2.5rem) + env(safe-area-inset-bottom, 0px))` }}>
          <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: heading, fontWeight: 400, fontSize: `min(${fitName(name, { letter: 0.62, max: name.length > 16 ? 12.5 : addressee ? 17 : 21 })}vw, ${addressee ? 9 : 13}vh, 7rem)`, lineHeight: 1, textWrap: "balance" }}>
            {name}{age !== null && <span className="sr-only">, {age} {age === 1 ? "ano" : "anos"}</span>}
          </h1>
          <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
          {addressee && <SplashAddressee name={addressee} f={{ ...f, heading: f.body }} labelColor={WHITE} nameColor={WHITE} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
          {partySize && <SplashPartySize text={partySize} f={f} c={{ ...c, primary: WHITE, text: WHITE }} />}
          <button type="button" className="splash-open-btn own-open-btn" style={{ background: WHITE, color: PLUM }}>
            {sanitizeText(inv.splashButton, "Puxar o laço")}
          </button>
        </div>
      </div>
    </div>
  );
}
