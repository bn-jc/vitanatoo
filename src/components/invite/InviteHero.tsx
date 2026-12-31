"use client";
import { isPlaceholderImage } from "@/lib/placeholder-photos";
import React from "react";
import { Heart, Calendar, MapPin } from "lucide-react";
import { type Invitation, type InviteColors, type InviteFonts, type Guest } from "@/lib/invitations";
import { type Template } from "@/lib/templates";
import { isWorld } from "@/lib/layouts";
import { useInviteLayout } from "./InviteLayoutContext";
import MagazineHero from "./magazine/MagazineHero";
import { resolveLayout } from "@/lib/layouts";
import CalendarDate from "./CalendarDate";
import VerseLine from "./VerseLine";
import { photoPosition } from "@/lib/cover-focus";
import SmallPhoto from "./SmallPhoto";
import BirthdayAge from "./BirthdayAge";
import { defaultHeroMessage, honoreeName, invitationType, isBirthday } from "@/lib/invitation-types";
import { renderFormattedText } from "@/lib/richText";
import { placeMapUrl } from "@/lib/first-moment";
import { formatDateWithWeekday } from "@/lib/date-utils";

/**
 * A birthday's hero: the birthday person's photo (the cover photo; their
 * initial in a circle until there is one), their name and the age being
 * celebrated, in the template's shape, border and fonts.
 */
function BirthdayPortrait({ inv, c, f, className, photoStyle, imgStyle }: {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  className: string;
  photoStyle: React.CSSProperties;
  imgStyle: React.CSSProperties;
}) {
  const name = honoreeName(inv);
  const photo = inv.splashImage;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1.1rem", marginBottom: "2rem", padding: "0 1.5rem" }}>
      <div className="couple-photo-frame">
        {photo ? (
          <div className={className} style={photoStyle}>
            <SmallPhoto src={photo} style={imgStyle} alt={name} />
          </div>
        ) : (
          <div aria-hidden="true" style={{ width: "min(56vw, 220px)", aspectRatio: "1", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: `${c.primary}14`, border: `1px solid ${c.primary}40`, color: c.primary, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(3.5rem, 16vw, 5.5rem)" }}>
            {name.charAt(0).toLocaleUpperCase("pt-PT")}
          </div>
        )}
      </div>
      {name && name !== inv.eventTitle?.trim() && (
        <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary, textAlign: "center" }}>
          {name}
        </div>
      )}
      <BirthdayAge age={inv.honoreeAge} f={f} c={c} />
    </div>
  );
}

/** What the hosts say: the guest's own message, the invitation's, or the usual words. */
export function heroMessage(inv: Invitation, guest: Guest | null | undefined, c: InviteColors) {
  return renderFormattedText((guest?.message && guest.message.trim() !== "") ? guest.message.trim() : (inv.message?.trim() || defaultHeroMessage(invitationType(inv))), "story", c);
}

interface InviteHeroProps {
  inv: Invitation;
  tmpl: Template;
  s: {
    photoShape: string;
    borderStyle: string;
  };
  c: InviteColors;
  f: InviteFonts;
  formatDate: (dateStr: string) => string;
  scrollToNext: () => void;
  guest?: Guest | null;
  /** A birthday whose opening screen already shows her photo (the "regal" layout): no second portrait here. */
  hidePortrait?: boolean;
  /** Starts at the top instead of centred, right under a compact opening (Invitation.compactOpening). */
  followsOpening?: boolean;
}

export default function InviteHero({
  inv,
  tmpl,
  s,
  c,
  f,
  formatDate,
  scrollToNext,
  guest,
  hidePortrait = false,
  followsOpening = false
}: InviteHeroProps) {
  const getPhotoStyleClass = () => {
    const shape = inv.photoShape || tmpl.styles.photoShape;
    return `couple-photo-img shape-${shape || "default"}`;
  };

  const getPhotoStyle = () => {
    const shape = inv.photoShape || tmpl.styles.photoShape;
    const base: React.CSSProperties = {};
    if (!shape) {
      base.borderRadius = "2rem";
    }
    return base;
  };

  const isDefaultNames = inv.brideName === "Noiva" && inv.groomName === "Noivo";
  // isContainFit: only true when shape is "original" OR when names are still default
  // AND the images are also the system placeholders. This prevents stacking/contain
  // for users who uploaded real photos but haven't changed their placeholder names yet.
  const hasPlaceholderImages = isPlaceholderImage(inv.brideImage) && isPlaceholderImage(inv.groomImage);
  const isContainFit = s.photoShape === "original" || (isDefaultNames && hasPlaceholderImages);

  /** `focus`: the photo's own focus point (Settings > O Casal); without one,
   * centre 25% (see photoPosition). Not for the uncropped ("contain") look, where it would
   * only shift the photo inside its frame. */
  const getImgStyle = (focus?: string | null): React.CSSProperties => {
    const shape = inv.photoShape || s.photoShape;
    const objectPosition = photoPosition(focus);
    if (shape === "diamond") {
      return { width: "140%", height: "140%", objectFit: "cover", objectPosition, transform: "rotate(-45deg) scale(1.2)" };
    }
    if (shape === "original" || (isDefaultNames && isPlaceholderImage(inv.brideImage) && isPlaceholderImage(inv.groomImage))) {
      return { width: "100%", height: "100%", objectFit: "contain" };
    }
    return { width: "100%", height: "100%", objectFit: "cover", objectPosition };
  };

  const birthday = isBirthday(inv);
  const layout = useInviteLayout();
  const magazine = layout === "magazine";
  // In the panels layout the person says it themselves, on the opening page (PanelsWelcome).
  const saidAlready = layout === "panels";
  // The birthday calendar takes after its template: regal, or confetti.
  // An invitation's stored effect defaults to "none", so the template's own
  // effect counts unless the owner picked another one.
  const effect = inv.specialEffect && inv.specialEffect !== "none" ? inv.specialEffect : tmpl.styles.specialEffect || "none";
  const calendarLook = {
    regal: resolveLayout(inv.layout, tmpl.styles.layout) === "regal",
    allGold: !!inv.regalGoldFrame,
    confetti: effect === "confetti",
  };

  const getBorder = () => {
    if (s.borderStyle === "thin") return `1px solid ${c.primary}40`;
    if (s.borderStyle === "ornate") return `4px double ${c.primary}60`;
    return "none";
  };

  /** The photo, or their initial in the same frame until there is one, instead of an empty frame. */
  const personPhoto = (src: string | null | undefined, focus: string | null | undefined, name: string) => src ? (
    <SmallPhoto src={src} style={getImgStyle(focus)} alt="" />
  ) : (
    <div aria-hidden="true" style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: `${c.primary}14`, color: c.primary, fontFamily: `'${f.heading}', serif`, fontSize: "clamp(3rem, 15vw, 6rem)", lineHeight: 1 }}>
      <span style={s.photoShape === "diamond" ? { transform: "rotate(-45deg)" } : undefined}>{name.trim().charAt(0).toLocaleUpperCase("pt-PT")}</span>
    </div>
  );

  // The cloth layout has just said their names, right above: under the photos only when there's more to say.
  const namedAbove = layout === "cloth" && ![inv.groomName, inv.brideName].some((n) => n.trim().includes(" "));

  /* Couple Photos — groom on the left, bride on the right (Mozambican convention) */
  const couplePhotos = (
    <div className={`couple-row couple-row-${s.photoShape || "default"} ${s.photoShape === "original" ? "couple-row-stacked" : ""}`}>
      <div className="couple-photo-item">
        <div className="couple-photo-frame" style={{ filter: isContainFit || s.photoShape === "polaroid" ? "none" : undefined }}>
          <div
            className={getPhotoStyleClass()}
            style={{
              ...getPhotoStyle(),
              border: isContainFit || s.photoShape === "heart" ? "none" : getBorder(),
              boxShadow: isContainFit ? "none" : undefined,
              background: isContainFit ? "transparent" : undefined
            }}
          >
            {personPhoto(inv.groomImage, inv.groomFocus, inv.groomName)}
          </div>
        </div>
        {!isDefaultNames && !namedAbove && (
          <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary }}>
            {inv.groomName}
          </div>
        )}
      </div>

      <div className="couple-heart" style={{ background: c.bg, border: `1px solid ${c.primary}40` }}>
        <Heart fill={c.primary} color={c.primary} size={24} className="anim-float" />
      </div>

      <div className="couple-photo-item">
        <div className="couple-photo-frame" style={{ filter: isContainFit || s.photoShape === "polaroid" ? "none" : undefined }}>
          <div
            className={getPhotoStyleClass()}
            style={{
              ...getPhotoStyle(),
              border: isContainFit || s.photoShape === "heart" ? "none" : getBorder(),
              boxShadow: isContainFit ? "none" : undefined,
              background: isContainFit ? "transparent" : undefined
            }}
          >
            {personPhoto(inv.brideImage, inv.brideFocus, inv.brideName)}
          </div>
        </div>
        {!isDefaultNames && !namedAbove && (
          <div className="couple-photo-name" style={{ fontFamily: `'${f.heading}', serif`, color: c.primary }}>
            {inv.brideName}
          </div>
        )}
      </div>
    </div>
  );
  const calendar = inv.dateStyle === "calendar" && inv.eventDate
    ? <CalendarDate date={inv.eventDate} c={c} f={f} birthday={birthday} look={calendarLook} honoree={honoreeName(inv)} />
    : null;
  const message = heroMessage(inv, guest, c);
  const hosts = birthday ? inv.hostsLine?.trim() : "";

  if (magazine) {
    return (
      <MagazineHero
        inv={inv}
        c={c}
        f={f}
        photos={couplePhotos}
        message={message}
        calendar={calendar}
        verse={<VerseLine text={inv.verseText} reference={inv.verseRef} c={c} f={f} />}
        formatDate={formatDate}
      />
    );
  }

  return (
    <div
      id="hero"
      className="invite-hero"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: followsOpening ? "flex-start" : "center",
        alignItems: "center",
        boxSizing: "border-box",
        position: "relative",
        width: "100%",
        margin: 0
      }}
    >
      {birthday ? (
        hidePortrait ? null : <BirthdayPortrait inv={inv} c={c} f={f} className={getPhotoStyleClass()} photoStyle={{ ...getPhotoStyle(), border: s.photoShape === "heart" ? "none" : getBorder() }} imgStyle={getImgStyle(inv.splashFocus)} />
      ) : (
        couplePhotos
      )}

      {/* Intro Text (set in from the screen edge, where the petals and balloons are, on templates with a setup) */}
      <div style={{ maxWidth: 450, textAlign: "center", ...(tmpl.setup ? { padding: "0 1.1rem", boxSizing: "border-box" } : {}) }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", color: c.muted, fontSize: "1.1rem" }}>
          {calendar ?? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", justifyContent: "center" }}>
              <Calendar size={20} color={c.primary} aria-hidden="true" /> <span>{formatDateWithWeekday(inv.eventDate)}</span>
            </div>
          )}
          {inv.location && (
            <a
              href={placeMapUrl(inv) ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="invite-hero-loc-btn"
              style={{
                "--inv-primary": c.primary,
                "--inv-text-muted": c.muted,
              } as React.CSSProperties}
            >
              <MapPin size={18} color={c.primary} />{" "}
              <span style={{ textDecoration: "underline", textDecorationStyle: "dotted", textUnderlineOffset: "4px" }}>
                {inv.location}
              </span>
            </a>
          )}
          <VerseLine text={inv.verseText} reference={inv.verseRef} c={c} f={f} />
          {!saidAlready && (
            <p style={{ lineHeight: 1.8, fontStyle: "italic", whiteSpace: "pre-line" }}>
              &ldquo;{message}&rdquo;
            </p>
          )}
          {hosts && (
            <p style={{ fontFamily: `'${f.heading}', serif`, color: c.primary, fontSize: "1.15rem", margin: 0, whiteSpace: "pre-line", ...(isWorld(layout) ? { fontFamily: `'${f.body}', sans-serif`, fontWeight: 700, textWrap: "balance" } : {}) }}>
              {/* Written on several lines, the names start on their own, under "Com carinho,". */}
              Com carinho,{hosts.includes("\n") ? "\n" : " "}{hosts}
            </p>
          )}
        </div>
      </div>

      <button
        onClick={scrollToNext}
        aria-label="Ver mais detalhes"
        style={{
          display: "flex",
          alignItems: "center",
          opacity: 0.5,
          background: "none",
          border: "none",
          cursor: "pointer",
          color: c.primary,
          // The arrow keeps its place; the padding makes it easy to tap.
          padding: "2rem 13px 13px",
          margin: "auto 0 -13px"
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ animation: "float 2s infinite" }}
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>
    </div>
  );
}
