"use client";
import { SplashAddressee, SplashPartySize, type CoverProps } from "./shared";
import { defaultSplashIntro, invitationType, isHonoreeAge } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { fitName } from "../thread/thread";
import { WHITE } from "../bold";
import { Animal, EARTH, SUN, Savanna } from "../trail/Safari";

const NIGHT = "#141B10";
const LEAF = "M0 0C-46-70-40-170 0-240C40-170 46-70 0 0Z";

/**
 * The "binoculars" cover (birthdays): whoever is celebrating, seen through a
 * pair of binoculars from among the leaves. The guest's tap brings them close.
 */
export default function BinocularsCover({ inv, c, f, addressee, partySize, firstName, handleOpenInvite, sanitizeText, formatDate, focusing }: CoverProps & { focusing: boolean }) {
  const age = isHonoreeAge(inv.honoreeAge) ? inv.honoreeAge : null;
  const name = inv.eventTitle?.trim() || firstName;
  const heading = `'${f.heading}', sans-serif`;
  const lens = (x: number) => `radial-gradient(circle calc(var(--w) * 0.292) at ${x}% 50%, #000 98.5%, transparent 100%)`;
  const lenses = `${lens(31)}, ${lens(69)}`;
  const away = { transition: "opacity 0.35s", opacity: focusing ? 0 : 1 } as const;
  return (
    <div
      data-testid="binoculars-cover"
      data-opens-invite
      onClick={handleOpenInvite}
      style={{ position: "relative", zIndex: 10, width: "100%", minHeight: "100%", flexGrow: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", background: NIGHT, color: WHITE, textAlign: "center", cursor: "pointer", overflow: "hidden" }}
    >
      {/* The leaves we hide behind. */}
      <svg aria-hidden="true" viewBox="0 0 400 700" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...away }}>
        {[[-6, 60, 70, 1], [-8, -4, 112, 1.1], [30, -20, 150, 0.9], [406, 40, -66, 1], [404, -10, -112, 1.15], [366, -26, -152, 0.9], [-10, 690, 44, 1.05], [-6, 640, 84, 0.8], [410, 700, -42, 1.05], [408, 640, -86, 0.8]].map(([x, y, r, s], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d={LEAF} fill={i % 2 ? "#2F4A25" : "#3E6130"} /><path d="M0 0V-216" stroke={NIGHT} strokeWidth="4" opacity="0.4" /></g>
        ))}
      </svg>

      <p style={{ position: "relative", margin: 0, padding: "clamp(1.4rem, 6vh, 3.5rem) 1.5rem 0.75rem", fontSize: "1.1rem", fontWeight: 700, lineHeight: 1.4, ...away }}>{sanitizeText(inv.splashIntro, defaultSplashIntro(invitationType(inv)))}</p>

      <div style={{ "--w": `min(98vw, ${addressee ? 58 : 72}vh, 720px)`, position: "relative", flexShrink: 0, width: "var(--w)", height: "calc(var(--w) * 0.66)" } as React.CSSProperties}>
        <svg aria-hidden="true" viewBox="0 0 100 66" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...away }}>
          <circle cx="31" cy="33" r="31" fill="#0A0E08" /><circle cx="69" cy="33" r="31" fill="#0A0E08" />
          <circle cx="31" cy="33" r="30.2" fill="none" stroke="#5D6B4C" strokeWidth="0.7" /><circle cx="69" cy="33" r="30.2" fill="none" stroke="#5D6B4C" strokeWidth="0.7" />
        </svg>
        <div className={focusing ? "lens-close" : undefined} style={{ position: "absolute", inset: 0, WebkitMaskImage: lenses, maskImage: lenses }}>
          <Savanna c={c} style={{ position: "absolute", inset: 0 }} />
          {!inv.splashImage && <Animal index={2} style={{ position: "absolute", left: "26%", top: "14%", width: "48%" }} />}
          {inv.splashImage && <img src={inv.splashImage} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }} />}
        </div>
      </div>

      <div style={{ position: "relative", width: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.7rem", padding: "0.75rem 1.25rem calc(clamp(1.1rem, 5vh, 3rem) + env(safe-area-inset-bottom, 0px))", ...away }}>
        <h1 style={{ margin: 0, maxWidth: "100%", fontFamily: heading, fontWeight: 400, fontSize: `min(${fitName(name, { letter: 0.82, max: name.length > 16 ? 9 : 14.5 })}vw, ${addressee ? 7.5 : 10}vh, 5.5rem)`, lineHeight: 1.12, textWrap: "balance" }}>{name}</h1>
        {age !== null && <p style={{ margin: 0, fontSize: "clamp(1.25rem, 5.6vw, 1.7rem)", fontWeight: 800, lineHeight: 1.2, color: SUN }}>faz {age} {age === 1 ? "ano" : "anos"}</p>}
        <p style={{ margin: 0, fontSize: "1.15rem", fontWeight: 700, lineHeight: 1.4 }}>{formatDate(inv.eventDate || "")}</p>
        {addressee && <SplashAddressee name={addressee} f={{ ...f, heading: f.body }} labelColor={WHITE} nameColor={WHITE} style={{ fontSize: "clamp(1.1rem, 4.5vw, 1.4rem)" }} />}
        {partySize && <SplashPartySize text={partySize} f={f} c={{ ...c, primary: WHITE, text: WHITE }} />}
        <button type="button" className="splash-open-btn own-open-btn" style={{ background: SUN, color: EARTH, fontWeight: 800 }}>
          {sanitizeText(inv.splashButton, "Ver mais de perto")}
        </button>
      </div>
    </div>
  );
}
