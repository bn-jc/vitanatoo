"use client";
import { type Invitation, type InviteColors, type InviteFonts } from "@/lib/invitations";
import { getShortPartySizeText } from "@/lib/date-utils";
import { inCoupleOrder } from "@/lib/couple-names";
import { honoreeName, isBirthday } from "@/lib/invitation-types";
import { getTemplate, type TemplateDecoration } from "@/lib/templates";
import FloralCorners from "./FloralCorners";
import FloatingBalloons from "./FloatingBalloons";
import CleanCover from "./splash/CleanCover";
import EnvelopeCover from "./splash/EnvelopeCover";
import GatefoldCover from "./splash/GatefoldCover";
import HeroCover from "./splash/HeroCover";
import SealCover from "./splash/SealCover";
import RegalCover from "./splash/RegalCover";
import KnotCover from "./splash/KnotCover";
import CandleCover from "./splash/CandleCover";
import SlashCover from "./splash/SlashCover";
import BinocularsCover from "./splash/BinocularsCover";
import RecordCover from "./splash/RecordCover";
import WrapCover from "./splash/WrapCover";
import BowCover from "./splash/BowCover";
import PenaltyCover from "./splash/PenaltyCover";
import { coverPhotoPosition } from "@/lib/cover-focus";
import type { CoverProps, EnvelopeState } from "./splash/shared";

interface SplashProps {
  isOpened: boolean;
  isClosing: boolean;
  envelopeState: EnvelopeState;
  inv: Invitation;
  theme: "light" | "dark";
  c: InviteColors;
  f: InviteFonts;
  handleOpenInvite: () => void;
  sanitizeText: (text: string | null | undefined, fallback?: string) => string;
  formatDate: (dateStr: string) => string;
  /** The guest this invite was sent to; the envelope is addressed to them.
   * Absent on the unpersonalized preview and the demos. */
  guestName?: string | null;
  /** How many people the guest's invite is for; shown under their name when 2+. */
  guestCount?: number | null;
  /** Corner flowers, drawn behind the envelope/clean splash too. */
  decoration?: TemplateDecoration;
}

export default function Splash({
  isOpened,
  isClosing,
  envelopeState,
  inv,
  theme,
  c,
  f,
  handleOpenInvite,
  sanitizeText,
  formatDate,
  guestName,
  guestCount,
  decoration
}: SplashProps) {
  if (isOpened || inv.showSplash === false) return null;
  const addressee = guestName?.trim() || "";
  const partySize = addressee ? getShortPartySizeText(guestCount) : null;
  // A birthday is about one person: no second name, so no "&".
  const [firstName, secondName] = isBirthday(inv)
    ? [honoreeName(inv), ""]
    : inCoupleOrder(inv.groomName, inv.brideName, inv.nameOrder);

  const cover: CoverProps = {
    inv,
    c,
    f,
    theme,
    whiteInk: theme === "dark" && !!inv.splashImage && !getTemplate(inv.templateId || "onyx").setup,
    addressee,
    partySize,
    firstName,
    secondName,
    handleOpenInvite,
    sanitizeText,
    formatDate
  };

  // Each made for one kind of event: two names to tie, one age to blow out.
  const knot = inv.splashStyle === "knot" && !isBirthday(inv);
  const candle = inv.splashStyle === "candle" && isBirthday(inv);
  const slash = inv.splashStyle === "slash" && isBirthday(inv);
  const penalty = inv.splashStyle === "penalty" && isBirthday(inv);
  const bow = inv.splashStyle === "bow" && isBirthday(inv);
  const binoculars = inv.splashStyle === "binoculars" && isBirthday(inv);
  const record = inv.splashStyle === "record" && isBirthday(inv);
  const wrap = inv.splashStyle === "wrap" && !isBirthday(inv);
  const gesturing = envelopeState !== "closed";

  return (
    <div
      style={{
        // No 100vh: on a phone that includes the area behind the browser bar,
        // so the bottom of the cover (the open button) fell off-screen.
        // position: fixed + inset: 0 already fills the visible viewport.
        minHeight: "100%",
        width: "100%",
        background:
          inv.splashStyle === "gatefold" && isClosing
            ? "transparent"
            : c.splash ?? (theme === "dark" ? "#121212" : "#fdfbf7"),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        transition: "background 0.8s ease-in-out, opacity 0.8s ease-in-out"
      }}
      className={`invite-splash${isClosing && inv.splashStyle !== "gatefold" ? " fade-out" : ""}`}
    >
      {/* A phone on its side is too short for some covers: let the splash
          scroll then, so the open button can always be reached. */}
      <style dangerouslySetInnerHTML={{ __html: "@media (orientation: landscape) and (max-height: 500px) { .invite-splash { overflow-y: auto !important; justify-content: safe center !important; } } .invite-splash:has([data-testid=\"seal-cover\"], [data-testid=\"knot-cover\"], [data-testid=\"candle-cover\"], [data-testid=\"slash-cover\"], [data-testid=\"penalty-cover\"], [data-testid=\"bow-cover\"], [data-testid=\"binoculars-cover\"], [data-testid=\"record-cover\"], [data-testid=\"wrap-cover\"]) { overflow-y: auto !important; justify-content: safe center !important; padding-bottom: env(safe-area-inset-bottom); }" }} />
      {/* Background decoration (Only if not using hero or gatefold, which have their own styled door/backdrop) */}
      {/* Fixed, not absolute: it stays put behind the cover when the splash scrolls (see above). */}
      {inv.splashStyle !== "hero" && inv.splashStyle !== "gatefold" && inv.splashStyle !== "regal" && !knot && !candle && !slash && !penalty && !bow && !binoculars && !record && !wrap && (
        inv.splashImage ? (
          <>
            <img
              src={inv.splashImage || undefined}
              alt=""
              style={{
                position: "fixed",
                top: "-5%",
                left: "-5%",
                width: "110%",
                height: "110%",
                // Tailwind's preflight caps images at 100% wide, which left
                // a bare strip down the right of this 110%-wide backdrop.
                maxWidth: "none",
                objectFit: "cover",
                objectPosition: coverPhotoPosition(inv),
                opacity: 0.35,
                filter: "blur(4px)"
              }}
            />
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: theme === "dark" ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.4)"
              }}
            />
          </>
        ) : (
          <div
            style={{
              position: "fixed",
              inset: 0,
              opacity: 0.05,
              backgroundImage: `radial-gradient(${c.primary} 1px, transparent 1px)`,
              backgroundSize: "40px 40px"
            }}
          />
        )
      )}

      {decoration === "flowers" && !candle && !slash && !penalty && !bow && !binoculars && !record && !wrap && inv.splashStyle !== "hero" && inv.splashStyle !== "gatefold" && (
        <FloralCorners primary={c.primary} theme={theme} />
      )}
      {decoration === "balloons" && !candle && !slash && !penalty && !bow && !binoculars && !record && !wrap && inv.splashStyle !== "hero" && inv.splashStyle !== "gatefold" && (
        <FloatingBalloons primary={c.primary} secondary={c.secondary} />
      )}
      {/* Each cover style draws itself; see ./splash. */}
      {knot ? (
        <KnotCover {...cover} tying={gesturing} />
      ) : candle ? (
        <CandleCover {...cover} blowing={gesturing} />
      ) : slash ? (
        <SlashCover {...cover} cutting={gesturing} />
      ) : penalty ? (
        <PenaltyCover {...cover} shooting={gesturing} />
      ) : bow ? (
        <BowCover {...cover} untying={gesturing} />
      ) : binoculars ? (
        <BinocularsCover {...cover} focusing={gesturing} />
      ) : record ? (
        <RecordCover {...cover} playing={gesturing} />
      ) : wrap ? (
        <WrapCover {...cover} unfolding={gesturing} />
      ) : inv.splashStyle === "seal" ? (
        <SealCover {...cover} />
      ) : inv.splashStyle === "regal" ? (
        <RegalCover {...cover} />
      ) : inv.splashStyle === "clean" ? (
        <CleanCover {...cover} />
      ) : inv.splashStyle === "hero" ? (
        <HeroCover {...cover} />
      ) : inv.splashStyle === "gatefold" ? (
        <GatefoldCover {...cover} isClosing={isClosing} />
      ) : (
        <EnvelopeCover {...cover} envelopeState={envelopeState} />
      )}
    </div>
  );
}
