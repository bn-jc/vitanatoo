"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType, isHonoreeAge } from "@/lib/invitation-types";
import { fitName } from "../thread/thread";
import { Ball, WHITE, grass, onShirt, shirtColour } from "../pitch/football";

/** The goal's net, in two sets of threads. */
const net = (on: string) => ["45deg", "-45deg"].map((turn) => `repeating-linear-gradient(${turn}, ${on}33 0 2px, transparent 2px 20px)`).join(", ");

/**
 * The "penalty" cover (birthdays): the name in the goal and the ball on the
 * spot. The guest's tap takes the penalty: it flies into the top corner.
 */
export default function PenaltyCover({ inv, c, f, addressee, partySize, firstName, handleOpenInvite, sanitizeText, formatDate, shooting }: CoverProps & { shooting: boolean }) {
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const name = inv.eventTitle?.trim() || firstName;
  const team = shirtColour(c);
  const on = onShirt(team);
  const heading = `'${f.heading}', sans-serif`;
  return (
    <div
      data-testid="penalty-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", background: team, color: on, textAlign: "center", cursor: "pointer", overflow: "hidden" }}
    >
      <p style={{ margin: 0, padding: "clamp(1rem, 4.5vh, 3rem) 1.25rem clamp(0.8rem, 3vh, 2rem)", fontSize: "1.1rem", fontWeight: 500, lineHeight: 1.4 }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>

      {/* The goal: it stands on the line where the grass starts. */}
      <div className={shooting ? "penalty-net" : undefined} style={{ flex: "1 1 auto", minHeight: "min(170px, 34vh)", maxHeight: 420, width: "min(88%, 680px)", boxSizing: "border-box", border: `9px solid ${on}`, borderBottom: "none", borderRadius: "7px 7px 0 0", backgroundImage: net(on), display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0.5rem" }}>
        <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: heading, fontSize: `min(${fitName(name, { room: 72, letter: 0.44, max: 34 })}vw, 21vh, 12rem)`, fontWeight: 900, lineHeight: 0.88, letterSpacing: "-0.01em", textTransform: "uppercase", textWrap: "balance" }}>{name}</h1>
        {age !== null && <p style={{ margin: "0.6rem 0 0", fontSize: "clamp(1.2rem, 5.4vw, 1.7rem)", fontWeight: 700, lineHeight: 1.1 }}>faz {age} {age === 1 ? "ano" : "anos"}</p>}
      </div>

      <div style={{ position: "relative", flex: "0 0 auto", width: "100%", boxSizing: "border-box", borderTop: `7px solid ${WHITE}`, ...grass(44), color: WHITE, display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem", padding: `${addressee ? "min(17vh, 8rem)" : "min(24vh, 12rem)"} 1.25rem calc(clamp(1.1rem, 4.5vh, 3rem) + env(safe-area-inset-bottom, 0px))` }}>
        <div aria-hidden="true" style={{ position: "absolute", top: addressee ? "2.2vh" : "5vh", left: "50%", width: "min(12.5vh, 104px)", marginLeft: "max(-6.25vh, -52px)" }}>
          <span style={{ position: "absolute", left: "8%", right: "8%", bottom: "-6%", height: "16%", borderRadius: "50%", background: "rgba(0,0,0,0.26)", opacity: shooting ? 0 : 1 }} />
          <Ball className={shooting ? "penalty-ball" : undefined} style={{ position: "relative", width: "100%" }} />
        </div>
        <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 600, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
        {addressee && <SplashAddressee name={addressee} f={{ ...f, heading: f.body }} labelColor={WHITE} nameColor={WHITE} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
        {partySize && <SplashPartySize text={partySize} f={f} c={{ ...c, primary: WHITE, text: WHITE }} />}
        <button type="button" className="splash-open-btn own-open-btn" style={{ background: WHITE, color: "#14161F" }}>
          {sanitizeText(inv.splashButton, "Marcar golo")}
        </button>
      </div>
      {shooting && <p aria-hidden="true" className="penalty-goal" style={{ fontFamily: heading, background: team, color: on }}>GOLO!</p>}
    </div>
  );
}
