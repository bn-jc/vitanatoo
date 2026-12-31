"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType, isHonoreeAge } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { Burst, INK, SpeedLines, spotColour } from "../panels/manga";

const WHITE = "#FFFFFF";

/**
 * The "slash" cover (birthdays): the front of a manga volume, the name as its
 * title and the age as its number. The tap cuts it in two along a diagonal and
 * the halves fly apart. On a wide screen it stands there as a book (--u, a
 * hundredth of its width, in invite.css).
 */
export default function SlashCover({ inv, c, f, addressee, partySize, firstName, handleOpenInvite, sanitizeText, formatDate, cutting }: CoverProps & { cutting: boolean }) {
  const spot = spotColour(c);
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const name = inv.eventTitle?.trim() || firstName;
  const heading = { fontFamily: `'${f.heading}', sans-serif`, fontWeight: 400 } as const;

  const face = (
    <div className="slash-volume" style={{ minHeight: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", background: spot, color: INK, textAlign: "center" }}>
      <div style={{ padding: "clamp(1.1rem, 4vh, 2.5rem) 1.25rem 0.9rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem" }}>
        <p style={{ margin: 0, fontSize: "1rem", fontWeight: 700, lineHeight: 1.4 }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>
        <h1 style={{ ...heading, margin: 0, maxWidth: "100%", fontSize: `min(calc(${fitName(name, { letter: 0.74, max: 25 })} * var(--u)), 15vh, 9rem)`, lineHeight: 1, letterSpacing: "-0.03em", textWrap: "balance" }}>
          {name}
          {age !== null && <span className="sr-only">, {age} {age === 1 ? "ano" : "anos"}</span>}
        </h1>
      </div>

      <div style={{ position: "relative", flex: 1, minHeight: addressee ? 110 : "min(170px, 30vh)", margin: "0 -6px" }}>
        <div style={{ position: "absolute", inset: 0, background: INK, clipPath: "polygon(0 7%, 100% 0, 100% 93%, 0 100%)" }}>
          <div style={{ position: "absolute", inset: "5px 0", overflow: "hidden", background: WHITE, clipPath: "polygon(0 7%, 100% 0, 100% 93%, 0 100%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {inv.splashImage
              ? <img src={inv.splashImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />
              : <><SpeedLines colour={INK} /><span aria-hidden="true" style={{ ...heading, position: "relative", fontSize: `min(calc(${age !== null && age > 99 ? 32 : 42} * var(--u)), 26vh)`, lineHeight: 1, letterSpacing: "-0.05em" }}>{age ?? name.charAt(0)}</span></>}
          </div>
        </div>
        {/* The volume's number, as on a spine. Without a photo it's already the picture. */}
        {age !== null && inv.splashImage && (
          <Burst fill={WHITE} line={INK} size="min(calc(31 * var(--u)), 21vh, 190px)" style={{ position: "absolute", right: "0.7rem", bottom: "-4%", transform: "rotate(8deg)" }}>
            <span aria-hidden="true" style={{ display: "block", fontSize: "min(calc(3.4 * var(--u)), 2.3vh, 1.25rem)", fontWeight: 700, lineHeight: 1 }}>Volume</span>
            <span aria-hidden="true" style={{ ...heading, display: "block", fontSize: `min(calc(${age > 99 ? 8 : 11} * var(--u)), ${age > 99 ? 5.5 : 7.5}vh, 4rem)`, lineHeight: 1 }}>{age}</span>
          </Burst>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem", padding: "1.1rem 1.25rem calc(clamp(1.1rem, 4vh, 2.5rem) + env(safe-area-inset-bottom, 0px))" }}>
        <p style={{ margin: 0, fontSize: "1.1rem", fontWeight: 700, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
        {addressee && <SplashAddressee name={addressee} f={{ ...f, heading: f.body }} labelColor={INK} nameColor={INK} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
        {partySize && <SplashPartySize text={partySize} f={f} c={{ ...c, primary: INK, text: INK }} />}
        <button type="button" className="splash-open-btn own-open-btn" style={{ background: INK, color: WHITE, borderRadius: 0 }}>
          {sanitizeText(inv.splashButton, "Abrir o volume")}
        </button>
      </div>
    </div>
  );

  return (
    <div data-testid="slash-cover" data-opens-invite onClick={handleOpenInvite} style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", flexGrow: 1, display: "grid", overflow: "hidden", background: c.bg, cursor: "pointer" }}>
      <SpeedLines colour={c.text} />
      <div className={cutting ? "slash-half slash-top" : undefined} style={{ position: "relative", gridArea: "1 / 1", minWidth: 0, display: "grid" }}>{face}</div>
      {cutting && <div aria-hidden="true" inert className="slash-half slash-bottom" style={{ position: "relative", gridArea: "1 / 1", minWidth: 0, display: "grid" }}>{face}</div>}
      {cutting && <div aria-hidden="true" className="slash-blade" />}
    </div>
  );
}
