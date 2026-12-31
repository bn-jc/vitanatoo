import React from "react";
import type { Template } from "@/lib/templates";
import type { Invitation } from "@/lib/invitations";
import { coverPhotoPosition } from "@/lib/cover-focus";
import type { InviteLayout } from "@/lib/layouts";
import { patternBackground } from "@/lib/templatePatterns";
import FloralCorners from "@/components/invite/FloralCorners";
import FloatingBalloons from "@/components/invite/FloatingBalloons";
import { TiedThread } from "@/components/invite/thread/thread";
import { Burst, INK, SpeedLines, spotColour } from "@/components/invite/panels/manga";
import { Shirt, WHITE, grass, shirtColour } from "@/components/invite/pitch/football";
import { boldColour } from "@/components/invite/bold";
import { Savanna } from "@/components/invite/trail/Safari";
import { print } from "@/components/invite/cloth/prints";
import { Disc } from "@/components/invite/vinyl/Disc";
import { Bow, boxColour, satin } from "@/components/invite/toybox/doll";
import { AgeCandles, Drip } from "@/components/invite/candles/cake";

interface TemplateMiniPreviewProps {
  template: Template;
  /** e.g. "Nélson & Sheila" */
  names: string;
  /** e.g. "19 Dezembro 2026" */
  date: string;
  title?: string;
  /** Overrides the template's own layout (e.g. an invitation's choice). */
  layout?: InviteLayout;
  /** Shrinks the whole drawing, for small tiles (1 = the card-sized design). */
  scale?: number;
  /** A cover photo behind a layout that opens on one (editorial, magazine), in place of the plain colour. */
  photo?: Pick<Invitation, "splashImage" | "splashFocus"> | null;
}

/** Size the drawing is designed at; `scale` shrinks it for smaller tiles. */
const W = 250;
const H = 190;

/**
 * A miniature of a template's opening screen — its layout (classic,
 * editorial, card…, see src/lib/layouts.ts), colors, fonts, photo shape
 * background pattern, corner flowers and opening doors — for template pickers and demo cards. Fills its
 * parent; plain markup with no hooks, so it renders on the server too.
 */
export default function TemplateMiniPreview({ template: t, names, date, title = "Casamento", layout, scale = 1, photo }: TemplateMiniPreviewProps) {
  const l = layout ?? t.styles.layout;
  const c = t.colors;
  const onPhoto = l === "editorial" || l === "magazine";
  const pattern = t.styles.pattern ? patternBackground(t.styles.pattern, c) : undefined;

  const outer: React.CSSProperties = {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: onPhoto ? `linear-gradient(160deg, ${c.primary}, ${c.text})` : c.bg,
    backgroundImage: onPhoto ? undefined : pattern,
  };

  return (
    <div style={outer} data-layout={l}>
      {onPhoto && photo?.splashImage && (
        <>
          <img src={photo.splashImage} alt="" loading="lazy" decoding="async" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(photo) }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.05), rgba(0,0,0,0.72))" }} />
        </>
      )}
      {t.styles.decoration === "flowers" && !onPhoto && <FloralCorners primary={c.primary} theme="light" size="34%" />}
      {t.styles.decoration === "balloons" && !onPhoto && <FloatingBalloons primary={c.primary} secondary={c.secondary} compact />}
      <div style={{ width: W, height: H, flexShrink: 0, position: "relative", transform: `scale(${scale})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {l === "editorial" && <Editorial t={t} names={names} date={date} title={title} />}
        {l === "magazine" && <Magazine t={t} names={names} date={date} title={title} />}
        {l === "card" && <Card t={t} names={names} date={date} title={title} />}
        {l === "classic" && <Classic t={t} names={names} date={date} title={title} />}
        {l === "thread" && <Thread t={t} names={names} date={date} title={title} />}
        {l === "candles" && <Candles t={t} names={names} date={date} title={title} />}
        {l === "panels" && <Panels t={t} names={names} date={date} title={title} />}
        {(l === "trail" || l === "cloth" || l === "vinyl") && <Bold t={t} names={names} date={date} title={title} />}
        {l === "toybox" && <Toybox t={t} names={names} date={date} title={title} />}
        {l === "pitch" && <Pitch t={t} names={names} date={date} title={title} />}
        {l === "regal" && <Regal t={t} names={names} date={date} title={title} />}
      </div>
      {t.setup?.splashStyle === "gatefold" && <OpenDoors t={t} />}
    </div>
  );
}

/** The gatefold cover's two doors, part-way open over the page. */
function OpenDoors({ t }: { t: Template }) {
  const door: React.CSSProperties = { position: "absolute", top: 0, bottom: 0, width: "11%", display: "flex", alignItems: "center", background: t.colors.card, boxShadow: "0 0 14px rgba(0,0,0,0.22)" };
  const handle = <span style={{ width: 2, height: "24%", margin: "0 5px", borderRadius: 2, background: t.colors.primary, opacity: 0.5 }} />;
  return (
    <>
      <div style={{ ...door, left: 0, justifyContent: "flex-end" }}>{handle}</div>
      <div style={{ ...door, right: 0 }}>{handle}</div>
    </>
  );
}

interface PartProps { t: Template; names: string; date: string; title: string }

function photoFrame(t: Template, tint: string, tilt: number): React.CSSProperties {
  const radius: Record<string, string> = { circle: "50%", arch: "22px 22px 4px 4px", squircle: "40%", square: "6px", polaroid: "2px", heart: "50% 50% 12px 12px", diamond: "4px" };
  const base: React.CSSProperties = { width: 40, height: 50, background: `${tint}30`, border: `2px solid ${tint}55`, borderRadius: radius[t.styles.photoShape] ?? "10px", transform: `rotate(${tilt}deg)` };
  if (t.styles.photoShape === "diamond") return { ...base, width: 36, height: 36, transform: "rotate(45deg)" };
  if (t.styles.photoShape === "circle") return { ...base, width: 44, height: 44 };
  if (t.styles.photoShape === "polaroid") return { ...base, boxSizing: "border-box", padding: 2, background: `linear-gradient(${tint}55, ${tint}55) content-box, #fff`, borderColor: "#fff", boxShadow: "0 3px 8px rgba(0,0,0,0.15)", borderBottomWidth: 9 };
  return base;
}

function Classic({ t, names, date, title }: PartProps) {
  const c = t.colors;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textAlign: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div style={photoFrame(t, c.primary, -4)} />
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: c.primary }} />
        <div style={photoFrame(t, c.secondary, 4)} />
      </div>
      <div style={{ fontFamily: `'${t.fonts.heading}', serif`, fontStyle: "italic", color: c.primary, fontSize: 26, lineHeight: 1.05 }}>{title}</div>
      <div style={{ fontFamily: `'${t.fonts.heading}', serif`, color: c.text, fontSize: 13, fontWeight: 700 }}>{names}</div>
      <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, color: c.muted, fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase" }}>{date}</div>
    </div>
  );
}

function Regal({ t, date, title }: PartProps) {
  const c = t.colors;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, textAlign: "center" }}>
      <div aria-hidden="true" style={{ color: c.primary, fontSize: 16, lineHeight: 1 }}>♛</div>
      <div style={{ width: 54, height: 68, borderRadius: "27px 27px 5px 5px", padding: 3, background: `linear-gradient(145deg, #FFF0BF, ${c.primary} 45%, ${c.secondary}aa)` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: "24px 24px 3px 3px", background: `radial-gradient(circle at 50% 38%, ${c.primary}40, ${c.card} 75%)` }} />
      </div>
      <div style={{ fontFamily: "'Alex Brush', 'Great Vibes', cursive", color: c.primary, fontSize: 24, lineHeight: 1 }}>{title}</div>
      <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, color: c.muted, fontSize: 7, letterSpacing: "0.2em", textTransform: "uppercase" }}>{date}</div>
    </div>
  );
}

function Editorial({ t, names, date, title }: PartProps) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", paddingBottom: 18, textAlign: "center", color: "#fff" }}>
      <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, fontSize: 7, letterSpacing: "0.35em", textTransform: "uppercase", opacity: 0.8, marginBottom: 6 }}>{title}</div>
      <div style={{ fontFamily: `'${t.fonts.heading}', serif`, fontSize: 28, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.02em" }}>{names}</div>
      <div style={{ width: 28, height: 1, background: "rgba(255,255,255,0.8)", margin: "10px 0 7px" }} />
      <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, fontSize: 7.5, letterSpacing: "0.28em", textTransform: "uppercase", opacity: 0.85 }}>{date}</div>
    </div>
  );
}

/** The cover photo's place is a darker band of the template's colour; the names stack large at the bottom left. */
function Magazine({ t, names, date, title }: PartProps) {
  return (
    <div style={{ width: "100%", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "0 20px 16px", color: "#fff" }}>
      <div style={{ fontFamily: `'${t.fonts.heading}', serif`, fontSize: 38, fontWeight: 500, lineHeight: 0.94, letterSpacing: "-0.03em" }}>
        {names.split(" & ").map((n, i) => <div key={i}>{i ? `& ${n}` : n}</div>)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 9, paddingTop: 6, borderTop: "1px solid rgba(255,255,255,0.65)", fontFamily: `'${t.fonts.body}', sans-serif`, fontSize: 8.5, fontWeight: 600 }}>
        <span>{date}</span><span>{title}</span>
      </div>
    </div>
  );
}

/** The names either side of the thread, tied into a heart between them. */
function Thread({ t, names, date }: PartProps) {
  const c = t.colors;
  const [first, second] = names.split(" & ");
  const name: React.CSSProperties = { fontFamily: `'${t.fonts.heading}', serif`, color: c.text, fontSize: 36, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.03em" };
  return (
    <div style={{ width: "100%", padding: "0 18px", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <div style={name}>{first}</div>
      <TiedThread color={c.primary} strokeWidth={5} ends filled style={{ width: 82, margin: "3px auto 6px" }} />
      {second && <div style={{ ...name, textAlign: "right" }}>{second}</div>}
      <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, color: c.muted, fontSize: 10, textAlign: "center", marginTop: 12 }}>{date}</div>
    </div>
  );
}

/** The name on icing dripping from the top, over the candles. */
function Candles({ t, names, date }: PartProps) {
  const c = t.colors;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", textAlign: "center" }}>
      <div style={{ position: "relative", alignSelf: "stretch", margin: "0 -300px", padding: "26px 0 8px", background: c.primary, color: "#fff", boxShadow: `0 -200px 0 200px ${c.primary}`, clipPath: "inset(-400px 0 -44px)" }}>
        <div style={{ fontFamily: `'${t.fonts.heading}', sans-serif`, fontSize: 34, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.04em" }}>{names}</div>
        <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, fontSize: 10, marginTop: 7 }}>{date}</div>
        <Drip colour={c.primary} style={{ position: "absolute", top: "100%", left: 0, right: 0, height: 22, backgroundSize: "90px 22px" }} />
      </div>
      <AgeCandles fill={c.primary} stripe={c.accent ?? c.card} still style={{ height: 74 }} />
    </div>
  );
}

function Panels({ t, names, date }: PartProps) {
  const c = t.colors;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", textAlign: "center" }}>
      <div style={{ alignSelf: "stretch", margin: "0 -300px", padding: "24px 0 30px", background: spotColour(c), color: INK, boxShadow: `0 -200px 0 200px ${spotColour(c)}`, clipPath: "polygon(0 -400px, 100% -400px, 100% calc(100% - 26px), 0 100%)" }}>
        <div style={{ fontFamily: `'${t.fonts.heading}', sans-serif`, fontSize: 32, lineHeight: 1.05, letterSpacing: "-0.03em" }}>{names}</div>
        <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, fontSize: 10, fontWeight: 700, marginTop: 5 }}>{date}</div>
      </div>
      <div style={{ position: "relative", flex: 1, alignSelf: "stretch", margin: "0 -40px", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <SpeedLines colour={c.text} />
        <Burst fill={spotColour(c)} line={INK} size="76px" style={{ color: INK }}><span style={{ fontFamily: `'${t.fonts.heading}', sans-serif`, fontSize: 24, lineHeight: 1 }}>!!</span></Burst>
      </div>
    </div>
  );
}

/** Safari, Capulana and Disco de Ouro: their first screen's one picture, with the name on it. */
function Bold({ t, names, date }: PartProps) {
  const c = t.colors;
  const bold = boldColour(c);
  const name = <span style={{ position: "relative", padding: "0 6px", fontFamily: `'${t.fonts.heading}', serif`, fontSize: 22, lineHeight: 1.1 }}>{names}</span>;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: WHITE, textAlign: "center" }}>
      <div style={{ position: "absolute", inset: "-200px -300px", ...(t.styles.layout === "cloth" ? print(1, bold, 42) : { background: bold }) }}>{t.styles.layout === "trail" && <div style={{ position: "absolute", inset: 200 }}><Savanna c={c} /></div>}</div>
      {t.styles.layout === "trail" && <>{name}<div style={{ position: "relative", width: 104, height: 104, borderRadius: "50%", background: c.accent }} /></>}
      {t.styles.layout === "vinyl" && <>{name}<Disc labelColour={c.text} style={{ width: 124 }} /></>}
      {t.styles.layout === "cloth" && <div style={{ position: "relative", padding: "16px 12px", background: bold, border: `4px solid ${c.accent}` }}>{name}</div>}
      <span className="sr-only">{date}</span>
    </div>
  );
}

function Toybox({ t, names, date }: PartProps) {
  const c = t.colors;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: WHITE }}>
      <div style={{ position: "absolute", inset: "-200px -300px", background: boxColour(c) }} />
      <div style={{ position: "relative", width: 104, height: 96, borderRadius: "52px 52px 0 0", background: c.bg, boxShadow: `0 0 0 4px ${WHITE}` }} />
      <div style={{ position: "absolute", left: -300, right: -300, top: "calc(50% + 14px)", height: 10, background: WHITE }} />
      <Bow fold={satin(c)} style={{ position: "relative", width: 78, marginTop: -20 }} />
      <span style={{ position: "relative", marginTop: -4, fontFamily: `'${t.fonts.heading}', serif`, fontSize: 26, lineHeight: 1.1 }}>{names}</span>
      <span className="sr-only">{date}</span>
    </div>
  );
}

function Pitch({ t, names, date }: PartProps) {
  const c = t.colors;
  const line = `3px solid ${WHITE}`;
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, color: WHITE }}>
      <div style={{ position: "absolute", inset: "-200px -300px", ...grass(26) }} />
      <div style={{ position: "absolute", left: -300, right: -300, top: "50%", borderTop: line }} />
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 172, height: 172, transform: "translate(-50%, -50%)", boxSizing: "border-box", border: line, borderRadius: "50%" }} />
      <Shirt name={names} number={null} colour={shirtColour(c)} font={t.fonts.heading} style={{ width: 128 }} />
      <span className="sr-only">{date}</span>
    </div>
  );
}

function Card({ t, names, date, title }: PartProps) {
  const c = t.colors;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, textAlign: "center" }}>
      <div style={{ fontFamily: `'${t.fonts.heading}', serif`, fontStyle: "italic", color: c.primary, fontSize: 26, lineHeight: 1.05 }}>{title}</div>
      <div style={{ fontFamily: `'${t.fonts.heading}', serif`, color: c.text, fontSize: 14, fontWeight: 700, marginTop: 2 }}>{names}</div>
      <div style={{ width: 24, height: 1, background: `${c.primary}70`, margin: "4px 0" }} />
      <div style={{ fontFamily: `'${t.fonts.body}', sans-serif`, color: c.muted, fontSize: 8, letterSpacing: "0.2em", textTransform: "uppercase" }}>{date}</div>
    </div>
  );
}
