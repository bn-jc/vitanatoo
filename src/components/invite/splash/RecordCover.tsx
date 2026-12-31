"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType, isHonoreeAge } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { WHITE, boldColour } from "../bold";
import { Disc, GOLD, INK } from "../vinyl/Disc";

/**
 * The "record" cover (birthdays): a gold record on the turntable, the photo on
 * its label. The guest's tap puts the needle down and it plays: the
 * invitation's music starts with the same tap.
 */
export default function RecordCover({ inv, c, f, addressee, partySize, firstName, handleOpenInvite, sanitizeText, formatDate, playing }: CoverProps & { playing: boolean }) {
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const name = inv.eventTitle?.trim() || firstName;
  const heading = `'${f.heading}', sans-serif`;
  const bold = boldColour(c);
  return (
    <div
      data-testid="record-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", background: bold, color: WHITE, textAlign: "center", cursor: "pointer", overflow: "hidden" }}
    >
      <div style={{ width: "100%", boxSizing: "border-box", padding: "clamp(1.1rem, 4.5vh, 3rem) 1.25rem 0.9rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.45rem" }}>
        <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 500, lineHeight: 1.4 }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>
        <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: heading, fontWeight: 400, fontSize: `min(${fitName(name, { letter: 0.6, max: name.length > 16 ? 11.5 : 19 })}vw, ${addressee ? 9 : 12}vh, 7rem)`, lineHeight: 1.06, textWrap: "balance" }}>{name}</h1>
        {age !== null && <p style={{ margin: 0, fontSize: "clamp(1.25rem, 5.6vw, 1.7rem)", fontWeight: 600, lineHeight: 1.2, color: "#FFDC8A" }}>faz {age} {age === 1 ? "ano" : "anos"}</p>}
      </div>

      <div style={{ position: "relative", flexShrink: 0, marginRight: "min(5vw, 1.5rem)", width: `min(84vw, ${addressee ? 43 : 54}vh, 580px)` }}>
        {/* The platter. */}
        <div aria-hidden="true" style={{ position: "absolute", inset: "-3.5%", borderRadius: "50%", background: "rgba(0,0,0,0.34)" }} />
        <Disc className={playing ? "record-playing" : undefined} label={0.5} hole={false} labelColour={INK} style={{ width: "100%" }}>
          {inv.splashImage
            ? <img src={inv.splashImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />
            : <span aria-hidden="true" style={{ fontFamily: heading, fontSize: "min(20vw, 12vh, 8rem)", lineHeight: 1, color: GOLD, transform: "translateY(-6%)" }}>{age ?? name.charAt(0)}</span>}
        </Disc>
        {/* The arm: it turns on its pivot until the needle is on the record. */}
        <svg aria-hidden="true" viewBox="0 0 100 100" className={playing ? "tonearm tonearm-down" : "tonearm"} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
          <circle cx="97" cy="5" r="7.5" fill={INK} /><circle cx="97" cy="5" r="4" fill="#D8DCDD" />
          <path d="M97 5L101 52L94 68" fill="none" stroke="#E9ECEC" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M96.4 63L90 77L85.5 75L91.5 61Z" fill={INK} stroke="#E9ECEC" strokeWidth="0.8" />
        </svg>
      </div>

      <div style={{ position: "relative", width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem", padding: "1.1rem 1.25rem calc(clamp(1.1rem, 4.5vh, 3rem) + env(safe-area-inset-bottom, 0px))" }}>
        <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
        {addressee && <SplashAddressee name={addressee} f={{ ...f, heading: f.body }} labelColor={WHITE} nameColor={WHITE} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
        {partySize && <SplashPartySize text={partySize} f={f} c={{ ...c, primary: WHITE, text: WHITE }} />}
        <button type="button" className="splash-open-btn own-open-btn" style={{ background: GOLD, color: INK }}>
          {sanitizeText(inv.splashButton, "Pôr a tocar")}
        </button>
      </div>
    </div>
  );
}
