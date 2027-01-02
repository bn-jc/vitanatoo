"use client";
import { parentRows } from "@/lib/parents";
import { useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { type Invitation, type Guest } from "@/lib/invitations";
import { demoRsvpGuest } from "@/lib/demo-invitations";
import { getTemplate, resolveDecoration } from "@/lib/templates";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { patternBackground } from "@/lib/templatePatterns";
import { formatDate } from "@/lib/date-utils";
import { type InviteTrackingContext } from "@/lib/posthog-client";
import { nextInviteSection, orderedInviteSections } from "@/lib/invite-sections";
import { showsRegistrySection } from "@/lib/registry-entries";

// Extracted Components
import MusicPlayer from "@/components/invite/MusicPlayer";
import Guestbook from "@/components/invite/Guestbook";
import SeatingRevealButton from "@/components/invite/SeatingRevealButton";
import Registry from "@/components/invite/Registry";
import SpecialEffects from "@/components/invite/SpecialEffects";
import FloralCorners from "@/components/invite/FloralCorners";
import FloatingBalloons from "@/components/invite/FloatingBalloons";
import RisingBalloons from "@/components/invite/RisingBalloons";
import CoupleNote from "@/components/invite/CoupleNote";
import ClosingPhoto from "@/components/invite/ClosingPhoto";
import ScrollytellingCouple from "@/components/invite/ScrollytellingCouple";
import Splash from "@/components/invite/Splash";
import InviteNavigation from "@/components/invite/InviteNavigation";
import GalleryLightbox from "@/components/invite/GalleryLightbox";
import GallerySection from "@/components/invite/GallerySection";
import VideoSection from "@/components/invite/VideoSection";
import DemoTemplateCta from "@/components/invite/DemoTemplateCta";
import ScrollNextButton from "@/components/invite/ScrollNextButton";
import { onShirt, shirtColour } from "@/components/invite/pitch/football";
import { boldColour, lineColour } from "@/components/invite/bold";
import ClothPanel from "@/components/invite/cloth/ClothPanel";
import { edgeImage } from "@/components/invite/cloth/prints";
import { boxColour, satin } from "@/components/invite/toybox/doll";
import InviteHero from "@/components/invite/InviteHero";
import StorySection from "@/components/invite/StorySection";
import ProgramSection from "@/components/invite/ProgramSection";
import RsvpSection from "@/components/invite/RsvpSection";
import InviteFooter from "@/components/invite/InviteFooter";
import WelcomeHeader from "@/components/invite/WelcomeHeader";
import { InviteLayoutContext } from "@/components/invite/InviteLayoutContext";
import MagazinePullQuote from "@/components/invite/magazine/MagazinePullQuote";
import ThreadPanel from "@/components/invite/thread/ThreadPanel";
import { creamColour, iceColour } from "@/components/invite/candles/cake";
import CakeSprinkles from "@/components/invite/candles/CakeSprinkles";
import { layoutFor, resolveLayout, isWorld } from "@/lib/layouts";
import { invitationType, noteLabel } from "@/lib/invitation-types";
import { resolveInviteColors } from "@/lib/invite-colors";
import { scrollBehaviour } from "@/lib/scroll-behaviour";
import "./invite.css";
import CoverPhotoReveal from "@/components/invite/CoverPhotoReveal";
import { useCountGuestOpen } from "@/hooks/invite/useCountGuestOpen";
import { useHideWhileReading } from "@/hooks/invite/useHideWhileReading";
import { useInviteTheme } from "@/hooks/invite/useInviteTheme";
import { useSplashOpening } from "@/hooks/invite/useSplashOpening";
import { useInviteRsvp } from "@/hooks/invite/useInviteRsvp";


interface InviteClientProps {
  initialInvitation: Invitation;
  guestId?: string;
  /** The guest's public fields (toPublicGuest()), when the server already
   * has them: the splash greets them from the first frame. Without it the
   * guest is fetched by guestId after the page loads. */
  initialGuest?: Guest | null;
  isOwner?: boolean;
  /** Set only on a public demo (its DEMO_INVITATIONS key, e.g. "demo-mpingo")
   * — shows a "Use this template" CTA that seeds a new, real invitation
   * from it. Never set for a real invitation. */
  demoSlug?: string;
}

/** The invitation with its list fields defaulted, without mutating the prop. */
function withListDefaults(inv: Invitation): Invitation {
  return { ...inv, galleryImages: inv.galleryImages ?? [], programItems: inv.programItems ?? [] };
}

const sanitizeText = (text: string | null | undefined, fallback: string = ""): string => {
  if (!text) return fallback;
  return text.trim() || fallback;
};

const scrollToSection = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: scrollBehaviour() });
};

export default function InviteClient({ initialInvitation, guestId, initialGuest = null, isOwner = false, demoSlug }: InviteClientProps) {
  useCountGuestOpen(guestId, isOwner);
  const id = initialInvitation.id;
  const inv = useMemo(() => withListDefaults(initialInvitation), [initialInvitation]);
  const tmpl = useMemo(() => getTemplate(initialInvitation.templateId || "onyx"), [initialInvitation.templateId]);
  const rsvp = useInviteRsvp(inv, guestId, initialGuest);
  const { guest } = rsvp;
  // Only a guest comes back to their own link; the owner and a demo's visitor came to see the opening.
  const splash = useSplashOpening(inv, !!guestId && !isOwner);
  const { isOpened } = splash;
  // The cover took the focus away with it: a keyboard or screen reader goes on from the top of the invitation.
  const mainRef = useRef<HTMLElement>(null);
  const arrived = isOpened && !splash.revealing && inv.showSplash !== false;
  useEffect(() => { if (arrived) mainRef.current?.focus({ preventScroll: true }); }, [arrived]);
  const [selectedImg, setSelectedImg] = useState<number | null>(null);
  const [theme, setTheme] = useInviteTheme(tmpl, inv.openTheme);

  const pageRef = useHideWhileReading<HTMLDivElement>(true);

  const tracking: InviteTrackingContext = { eventSlug: inv.slug, guestSlug: guest?.slug, guestName: guest?.name };

  const c = resolveInviteColors(inv, tmpl, theme);
  const f = {
    heading: tmpl.fonts.heading,
    body: tmpl.fonts.body
  };
  const s = {
    photoShape: inv.photoShape || tmpl.styles.photoShape,
    borderStyle: inv.borderStyle || tmpl.styles.borderStyle
  };

  const decoration = resolveDecoration(inv.decoration, tmpl);
  const effect = inv.specialEffect || tmpl.styles.specialEffect || "none";
  const type = invitationType(inv);
  const birthday = type === "birthday";

  // The closing photo (e.g. the family's) goes at the very end, or just above
  // the mural when the owner chose that (Invitation.closingPlacement).
  const closingAboveMessages = inv.closingPlacement === "messages";
  const closingPhoto = <ClosingPhoto image={inv.closingImage} focus={inv.closingFocus} text={inv.closingText} signature={inv.closingSignature} arch={s.photoShape === "arch"} c={c} f={f} />;

  const hasParentsDisplay = parentRows(inv).length > 0;
  const layout = layoutFor(resolveLayout(inv.layout, tmpl.styles.layout), birthday);
  const magazine = layout === "magazine";
  // These are already standing behind the cover as it fades; the older layouts
  // keep their own arrival, after it.
  const world = layout === "thread" || isWorld(layout);
  const shown = isOpened || (world && splash.isClosing);
  const sectionPadding = magazine ? "clamp(4rem, 14vw, 7rem) var(--mag-gutter) 0" : "3rem 1.5rem";

  const sections = orderedInviteSections(inv);

  const scrollToNextFrom = (currentId: string) => {
    const next = nextInviteSection(sections, currentId);
    if (next) scrollToSection(next);
  };

  const scrollToNext = () => {
    if (sections.includes('couple-intro')) scrollToSection('couple-intro');
    else scrollToNextFrom('hero');
  };

  const renderScrollButton = (currentId: string) =>
    // A magazine reads straight on; its ruled titles already say what's next. So does the thread.
    magazine || layout === "thread" || isWorld(layout) || nextInviteSection(sections, currentId) === null
      ? null
      : <ScrollNextButton color={c.primary} onClick={() => scrollToNextFrom(currentId)} />;

  // Before the mural on new invitations, after it on older ones (Invitation.giftsFirst).
  const giftSection = showsRegistrySection(inv) && (
    <div id="registry" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: sectionPadding, boxSizing: "border-box" }}>
      <Registry inv={inv} colors={c} fonts={f} title={inv.registryTitle || "Lista de Presentes"} />
      {renderScrollButton('registry')}
    </div>
  );

  // ── Main Layout ──────────────────────────────────────────────────────────

  return (
    <InviteLayoutContext.Provider value={layout}>
      {/* Decorative fonts used only on the invite page — loaded here to avoid polluting global CSS.
          Caveat (handwriting) only when the couple's note, the calendar's countdown or the wax-seal cover uses it. */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href={`https://fonts.googleapis.com/css2?family=Alex+Brush&family=Great+Vibes${inv.coupleNote?.trim() || (inv.dateStyle === "calendar" && layout !== "thread" && !isWorld(layout)) || inv.splashStyle === "seal" ? "&family=Caveat:wght@500;700" : ""}&display=swap`}
      />
    {/* Whoever asked their phone for less motion gets it here too (and in invite.css). */}
    <MotionConfig reducedMotion="user">
    <div ref={pageRef} className={["invite-page", magazine && "invite-magazine", layout === "thread" && "invite-thread", layout === "candles" && "invite-candles", layout === "panels" && "invite-panels", layout === "pitch" && "invite-pitch", layout === "toybox" && "invite-toybox", layout === "trail" && "invite-trail", layout === "cloth" && "invite-cloth", layout === "vinyl" && "invite-vinyl", isWorld(layout) && "invite-world", inv.easyReading && "invite-easy"].filter(Boolean).join(" ")} style={{
      ...(layout === "thread" || isWorld(layout) ? { "--ink": c.text, "--paper": c.bg, "--own-primary": c.primary, "--own-card": c.card, ...(layout === "trail" || layout === "cloth" || layout === "vinyl" ? { "--bold": boldColour(c), "--line": lineColour(c) } : {}), ...(layout === "cloth" ? { "--edge": edgeImage(boldColour(c)) } : {}), ...(layout === "toybox" ? { "--box": boxColour(c), "--satin": satin(c) } : {}), ...(layout === "pitch" ? { "--team": shirtColour(c), "--on-team": onShirt(shirtColour(c)) } : {}), ...(layout === "candles" ? { "--ice": iceColour(c), "--cream": creamColour(c) } : {}) } as React.CSSProperties : {}),
      ...(magazine ? { "--mag-primary": c.primary, "--mag-on-primary": c.onFill ?? "#fff", "--mag-text": c.text, "--mag-bg": c.bg } as React.CSSProperties : {}),
      minHeight: "100vh",
      width: "100%",
      overflowX: "hidden",
      // Positioned and isolated so the corner flowers (zIndex -1) sit above
      // the background but under every section.
      position: "relative",
      isolation: "isolate",
      backgroundColor: c.bg,
      color: c.text,
      fontFamily: `'${f.body}', sans-serif`,
      backgroundImage: tmpl.styles.pattern
        ? patternBackground(tmpl.styles.pattern, c)
        : inv.templateId === 'vitana' ? `url("https://www.transparenttextures.com/patterns/natural-paper.png")` : 'none',
      backgroundAttachment: "fixed"
    }}>
      {decoration === "flowers" && <FloralCorners primary={c.primary} theme={theme} zIndex={-1} />}
      {/* Rising balloons replace the flat side balloons, so the page never shows two kinds at once. */}
      {decoration === "balloons" && effect !== "balloons" && <FloatingBalloons primary={c.primary} secondary={c.secondary} zIndex={-1} />}
      {effect === "balloons" ? (
        <RisingBalloons primary={c.primary} secondary={c.secondary} bg={c.bg} started={isOpened} celebrate={rsvp.rsvpStatus === "CONFIRMED"} edges={!!tmpl.setup} zIndex={-1} />
      ) : effect === "confetti" && layout === "candles" ? (
        isOpened && <CakeSprinkles c={c} />
      ) : effect !== "none" && <SpecialEffects type={effect} color={c.primary} edges={!!tmpl.setup} />}

      <InviteNavigation
        isOpened={isOpened}
        c={c}
        theme={theme}
        setTheme={setTheme}
        activeSections={sections}
        tracking={tracking}
        answered={rsvp.rsvpDone}
        storyLabel={birthday ? "História" : "Casal"}
      />

      <Splash
        isOpened={isOpened}
        isClosing={splash.isClosing}
        envelopeState={splash.envelopeState}
        inv={inv}
        theme={theme}
        c={c}
        f={f}
        handleOpenInvite={splash.openInvite}
        sanitizeText={sanitizeText}
        formatDate={formatDate}
        guestName={guest?.name}
        guestCount={guest?.count}
        decoration={decoration}
      />

      {splash.revealing && (
        <CoverPhotoReveal inv={inv} c={c} f={f} theme={theme} formatDate={formatDate} onDone={splash.endReveal} />
      )}

      {/* Main Content */}
      <div className={world ? undefined : "anim-up"} style={{ display: shown ? "block" : "none", opacity: shown ? 1 : 0, ...(world ? {} : { transition: "opacity 0.5s" }) }}>
        {/* Back button - Only show for the invite owner */}
        {isOwner && (
          <div style={{ position: "fixed", top: "1.5rem", left: "1.5rem", zIndex: 50 }}>
            <Link href={`/dashboard/${id}`} style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.2rem", borderRadius: "999px", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(10px)", border: `1px solid ${c.primary}40`, color: c.text, textDecoration: "none", fontSize: "0.9rem", fontWeight: 600, touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
              <ArrowLeft size={15} /> Início
            </Link>
          </div>
        )}

        {demoSlug && <DemoTemplateCta demoSlug={demoSlug} tmpl={tmpl} c={c} />}

        {!magazine && layout !== "thread" && !isWorld(layout) && <div style={{ position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)", width: 600, height: 600, background: `radial-gradient(circle, ${c.primary}15, transparent 70%)`, borderRadius: "50%", pointerEvents: "none", zIndex: 0 }} />}

        <main ref={mainRef} tabIndex={-1} className="invite-main" style={{
          outline: "none",
          position: "relative",
          zIndex: 1,
          maxWidth: '1000px',
          margin: "0 auto",
        }}>

          {/* Welcome Header */}
          <WelcomeHeader
            inv={inv}
            layout={layout}
            c={c}
            f={f}
            guest={guest}
            hasParentsDisplay={hasParentsDisplay}
            welcomeText={sanitizeText(inv.welcomeText)}
            formatDate={formatDate}
            onScrollNext={() => scrollToSection('hero')}
            onSeeDetails={rsvp.rsvpDone && rsvp.rsvpStatus === "CONFIRMED" ? () => scrollToSection(sections.includes("program") ? "program" : "rsvp-card") : undefined}
          />

          {/* ── Sections ── */}
          <>
              {/* Hero / Couple Photos */}
              <InviteHero
                inv={inv}
                tmpl={tmpl}
                c={c}
                f={f}
                s={s}
                formatDate={formatDate}
                scrollToNext={scrollToNext}
                guest={guest}
                hidePortrait={birthday && (layout === "regal" || isWorld(layout))}
                followsOpening={!!inv.compactOpening && layout !== "editorial" && !(birthday && layout === "regal")}
              />

              {/* Couple Intro / Scrollytelling — the component renders its own <section id="couple-intro"> with height: 100vh. Weddings only. */}
              {magazine ? (
                <MagazinePullQuote title={inv.coupleTitle} subtitle={inv.coupleSubtitle} c={c} f={f} />
              ) : layout === "thread" ? (
                <ThreadPanel title={inv.coupleTitle} subtitle={inv.coupleSubtitle} c={c} f={f} />
              ) : layout === "cloth" ? (
                <ClothPanel title={inv.coupleTitle} subtitle={inv.coupleSubtitle} c={c} f={f} />
              ) : !birthday && (
                <ScrollytellingCouple
                  colors={c}
                  fonts={f}
                  title={inv.coupleTitle}
                  subtitle={inv.coupleSubtitle}
                  onScrollNext={() => scrollToNextFrom('couple-intro')}
                />
              )}

              {/* Story */}
              <StorySection inv={inv} c={c} f={f} renderScrollButton={renderScrollButton} />

              {/* Program */}
              <ProgramSection inv={inv} c={c} f={f} renderScrollButton={renderScrollButton} />

              <GallerySection inv={inv} c={c} f={f} onOpen={setSelectedImg} renderScrollButton={renderScrollButton} />

              <VideoSection inv={inv} c={c} f={f} renderScrollButton={renderScrollButton} />

              {/* RSVP */}
              <RsvpSection
                inv={inv}
                guest={guest ?? demoRsvpGuest(inv)}
                c={c}
                f={f}
                rsvpDone={rsvp.rsvpDone}
                rsvpStatus={rsvp.rsvpStatus}
                rsvpError={rsvp.rsvpError}
                whatsappReplyComing={rsvp.whatsappReplyComing}
                setRsvpDone={rsvp.setRsvpDone}
                handleRSVP={rsvp.handleRSVP}
                isRsvpDeadlinePassed={rsvp.isRsvpDeadlinePassed}
                getRsvpDeadlineText={rsvp.getRsvpDeadlineText}
                renderScrollButton={renderScrollButton}
                countdownTick={tmpl.styles.countdownTick}
              />

              {inv.giftsFirst && giftSection}

              {closingAboveMessages && closingPhoto}

              {/* Guestbook */}
              {inv.showGuestbook && (
                <div id="messages" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: sectionPadding, boxSizing: "border-box" }}>
                  <Guestbook invitationId={id} colors={c} fonts={f} predefinedAuthor={guest?.name} title={inv.messagesTitle || "Felicitações"} ownColours={!!tmpl.setup} guestId={guestId} invitationType={type} />
                  {renderScrollButton('messages')}
                </div>
              )}

              {!inv.giftsFirst && giftSection}
              <CoupleNote note={inv.coupleNote} signature={birthday ? (inv.hostsLine?.trim() || formatCoupleFirstNames(inv)) : formatCoupleFirstNames(inv)} label={noteLabel(type)} c={c} />
              {!closingAboveMessages && closingPhoto}
            </>

        </main>

        <InviteFooter colors={c} source={demoSlug ? "demo" : "invite"} plain={initialInvitation.id === "preview"} tracking={tracking} />
      </div>

      {/* Background Music Player */}
      {isOpened && inv.musicUrl && inv.musicUrl !== "none" && <MusicPlayer url={inv.musicUrl} color={c.primary} forcePlay={!demoSlug} lyrics={inv.lyrics} tracking={tracking} />}

      {/* Seating "reveal" — a floating button/modal, not a scrollable page
          section: nothing to show until a specific guest is identified. */}
      {isOpened && inv.showSeating && (
        <SeatingRevealButton declined={rsvp.rsvpDone && rsvp.rsvpStatus === "DECLINED"} hosts={birthday ? "quem convida" : "os noivos"} invitationId={id} colors={c} fonts={f} showSeatMap={!!inv.showSeatMap} revealDate={inv.seatingRevealDate} revealNote={inv.seatingRevealNote} registry={inv.showRegistry ? { revealDate: inv.registryRevealDate } : undefined} guest={guest} title={inv.seatingTitle || "Mapa de Mesas"} tracking={tracking} />
      )}

      {/* Lightbox Modal */}
      <GalleryLightbox
        selectedImg={selectedImg}
        setSelectedImg={setSelectedImg}
        galleryImages={inv.galleryImages}
      />

      {/* SVG ClipPath for Heart Shape */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }}>
        <defs>
          <clipPath id="heart-clip-path" clipPathUnits="objectBoundingBox">
            <path d="M 0.5, 0.25 C 0.5, 0.25 0.35, 0.03 0.18, 0.03 C 0.08, 0.03 0, 0.11 0, 0.23 C 0, 0.4 0.18, 0.58 0.5, 0.88 C 0.82, 0.58 1, 0.4 1, 0.23 C 1, 0.11 0.92, 0.03 0.82, 0.03 C 0.65, 0.03 0.5, 0.25 0.5, 0.25 Z" />
          </clipPath>
        </defs>
      </svg>

    </div>
    </MotionConfig>
    </InviteLayoutContext.Provider>
  );
}
