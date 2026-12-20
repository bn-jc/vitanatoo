"use client";
import { useEffect, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { Heart, ArrowLeft, Copy } from "lucide-react";
import Link from "next/link";
import { type Invitation, type Guest } from "@/lib/invitations";
import { isDemoInvitationId, demoRsvpGuest } from "@/lib/demo-invitations";
import { getTemplate, resolveDecoration, type Template } from "@/lib/templates";
import { formatCoupleFirstNames } from "@/lib/couple-names";
import { patternBackground } from "@/lib/templatePatterns";
import { formatDate } from "@/lib/date-utils";
import { posthog, trackSalesContact, type InviteTrackingContext } from "@/lib/posthog-client";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl, isBrandSite } from "@/lib/instance-mode";

// Extracted Components
import SectionTitle from "@/components/invite/SectionTitle";
import MusicPlayer from "@/components/invite/MusicPlayer";
import Guestbook from "@/components/invite/Guestbook";
import SeatingRevealButton from "@/components/invite/SeatingRevealButton";
import Registry from "@/components/invite/Registry";
import SpecialEffects from "@/components/invite/SpecialEffects";
import FloralCorners from "@/components/invite/FloralCorners";
import FloatingBalloons from "@/components/invite/FloatingBalloons";
import CoupleNote from "@/components/invite/CoupleNote";
import ClosingPhoto from "@/components/invite/ClosingPhoto";
import ScrollytellingCouple from "@/components/invite/ScrollytellingCouple";
import Splash from "@/components/invite/Splash";
import InviteNavigation from "@/components/invite/InviteNavigation";
import GalleryLightbox from "@/components/invite/GalleryLightbox";
import InviteHero from "@/components/invite/InviteHero";
import StorySection from "@/components/invite/StorySection";
import ProgramSection from "@/components/invite/ProgramSection";
import RsvpSection, { type RsvpDetails } from "@/components/invite/RsvpSection";
import InviteFooter from "@/components/invite/InviteFooter";
import WelcomeHeader from "@/components/invite/WelcomeHeader";
import { InviteLayoutContext } from "@/components/invite/InviteLayoutContext";
import { resolveLayout } from "@/lib/layouts";
import { invitationType, noteLabel, videoTitle } from "@/lib/invitation-types";
import { getRsvpDeadline, formatRsvpDeadline, isRsvpDeadlinePassed as isInvitationRsvpDeadlinePassed } from "@/lib/rsvp-deadline";
import { resolveInviteColors } from "@/lib/invite-colors";
import "./invite.css";
import CoverPhotoReveal from "@/components/invite/CoverPhotoReveal";
import { coverPhotoPosition, photoPosition, revealsCoverPhoto } from "@/lib/cover-focus";
import { useCountGuestOpen } from "@/hooks/invite/useCountGuestOpen";
import SmallPhoto from "@/components/invite/SmallPhoto";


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

// The device's light/dark setting (Android, iOS and desktop browsers all
// expose it via prefers-color-scheme), read as an external store so it's
// available from the first client render without an effect. The server has
// no device to ask, so its snapshot is null ("unknown").
const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
const hasMatchMedia = () => typeof window !== "undefined" && typeof window.matchMedia === "function";
function subscribeToColorScheme(onChange: () => void) {
  if (!hasMatchMedia()) return () => {};
  const mql = window.matchMedia(DARK_SCHEME_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}
const getDevicePrefersDark = () => (hasMatchMedia() ? window.matchMedia(DARK_SCHEME_QUERY).matches : null);
const getServerPrefersDark = () => null;

export default function InviteClient({ initialInvitation, guestId, initialGuest = null, isOwner = false, demoSlug }: InviteClientProps) {
  useCountGuestOpen(guestId, isOwner);
  const id = initialInvitation.id;
  const [inv, setInv] = useState<Invitation>(() => withListDefaults(initialInvitation));
  const [tmpl, setTmpl] = useState<Template>(() => getTemplate(initialInvitation.templateId || "onyx"));
  const instance = useInstance();
  const initialResponse = initialGuest?.status === "CONFIRMED" || initialGuest?.status === "DECLINED" ? initialGuest.status : null;
  const [guest, setGuest] = useState<Guest | null>(initialGuest);
  const [rsvpDone, setRsvpDone] = useState(initialResponse !== null);
  const [rsvpStatus, setRsvpStatus] = useState<'CONFIRMED' | 'DECLINED' | null>(initialResponse);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  // Whether the server is sending the guest a WhatsApp reply to this RSVP.
  const [whatsappReplyComing, setWhatsappReplyComing] = useState(false);
  const [openedByGuest, setIsOpened] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  // The cover photo's moment between the cover and the invitation
  // (CoverPhotoReveal; Invitation.splashReveal).
  const [revealing, setRevealing] = useState(false);
  const [selectedImg, setSelectedImg] = useState<number | null>(null);
  // Gallery photos open the lightbox, so they behave as buttons: reachable
  // with Tab, named for screen readers, opened with Enter or Space too.
  const galleryPhotoProps = (i: number) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": inv?.galleryImages?.[i]?.caption || `Ver foto ${i + 1}`,
    onClick: () => setSelectedImg(i),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedImg(i); }
    },
  });
  const [envelopeState, setEnvelopeState] = useState<'closed' | 'opening' | 'open' | 'slid-out'>('closed');

  const sanitizeText = (text: string | null | undefined, fallback: string = ""): string => {
    if (!text) return fallback;
    return text.trim() || fallback;
  };

  /** The cover has gone: show the invitation, with the cover photo's
   * moment on top of it first when the couple turned that on. */
  const finishOpening = () => {
    setIsOpened(true);
    if (inv && revealsCoverPhoto(inv)) setRevealing(true);
  };

  const handleOpenInvite = () => {
    if (inv?.splashStyle === 'clean' || inv?.splashStyle === 'hero' || inv?.splashStyle === 'gatefold' || inv?.splashStyle === 'regal') {
      setIsClosing(true);
      setTimeout(finishOpening, 800);
      return;
    }

    if (envelopeState !== 'closed') return;
    setEnvelopeState('opening');
    setTimeout(() => {
      setEnvelopeState('open');
      // Hold here, fully risen out of the envelope and unobscured, long
      // enough for the guest to actually read the couple's names and date
      // before the card slides away.
      setTimeout(() => {
        setEnvelopeState('slid-out');
        setIsClosing(true);
        setTimeout(finishOpening, 800);
      }, 2800);
    }, 700);
  };

  // With the splash turned off there's nothing to open: the invitation
  // starts open.
  const isOpened = openedByGuest || inv?.showSplash === false;

  // Lock scroll while the splash (or the cover photo's moment) is visible
  useEffect(() => {
    if (!isOpened || revealing) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpened, revealing]);

  // The guest's own choice (the button in InviteNavigation) wins; otherwise
  // follow the device's light/dark setting; before that's known (on the
  // server) fall back to the template's default category.
  const [chosenTheme, setTheme] = useState<'light' | 'dark' | null>(null);
  const devicePrefersDark = useSyncExternalStore(subscribeToColorScheme, getDevicePrefersDark, getServerPrefersDark);
  // A template can open in its own theme whatever the device says (Noite de
  // Festa opens at night); the guest can still switch.
  const theme: 'light' | 'dark' =
    chosenTheme ?? tmpl.defaultTheme ?? (devicePrefersDark === null ? (tmpl.category === 'Dark' ? 'dark' : 'light') : devicePrefersDark ? 'dark' : 'light');

  useEffect(() => {
    async function load() {
      // Set values based on current initialInvitation if it changes
      setInv(withListDefaults(initialInvitation));
      const t = getTemplate(initialInvitation.templateId || "onyx");
      setTmpl(t);

      const applyGuest = (g: Guest) => {
        setGuest(g);
        if (g.status === "CONFIRMED" || g.status === "DECLINED") {
          setRsvpDone(true);
          setRsvpStatus(g.status as 'CONFIRMED' | 'DECLINED');
        }
      };

      // Already in the page when the server resolved the guest's link.
      if (initialGuest) {
        applyGuest(initialGuest);
        return;
      }
      if (guestId && initialInvitation.id) {
        // Fetch only this specific guest — avoids loading the full list client-side
        try {
          const res = await fetch(`/api/guests/${guestId}`);
          if (res.ok) applyGuest(await res.json());
        } catch {
          // Guest fetch failed silently — RSVP will still work via the API
        }
      }
    }
    load();
  }, [initialInvitation, guestId, initialGuest]);

  if (!inv || !tmpl) return null;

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
  const type = invitationType(inv);
  const birthday = type === "birthday";

  // The closing photo (e.g. the family's) goes at the very end, or just above
  // the mural when the owner chose that (Invitation.closingPlacement).
  const closingAboveMessages = inv.closingPlacement === "messages";
  const closingPhoto = <ClosingPhoto image={inv.closingImage} focus={inv.closingFocus} text={inv.closingText} signature={inv.closingSignature} arch={s.photoShape === "arch"} c={c} f={f} />;

  const hasBrideParents = !!(inv.brideMother || inv.brideFather);
  const hasGroomParents = !!(inv.groomMother || inv.groomFather);
  const hasParentsDisplay = (inv.showParents !== false) && (hasBrideParents || hasGroomParents);
  const layout = resolveLayout(inv.layout, tmpl.styles.layout);

  const isRsvpDeadlinePassed = () => {
    if (!inv) return false;
    if (isDemoInvitationId(inv.id)) return false;
    return isInvitationRsvpDeadlinePassed(inv);
  };

  const getRsvpDeadlineText = () => {
    if (!inv) return "";
    const deadline = getRsvpDeadline(inv);
    if (!deadline) return "";
    return formatRsvpDeadline(deadline.date);
  };

  const handleRSVP = async (status: 'CONFIRMED' | 'DECLINED', details?: RsvpDetails) => {
    setRsvpError(null);
    setWhatsappReplyComing(false);
    if (isRsvpDeadlinePassed()) {
      setRsvpError("O período de confirmação de presença (RSVP) já terminou.");
      return;
    }
    if (guestId && guest) {
      try {
        const res = await fetch(`/api/guests/${guestId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, ...details }),
        });
        if (!res.ok) {
          setRsvpError("Ocorreu um erro ao guardar a sua confirmação. Por favor, tente novamente.");
          if (posthog.__loaded) posthog.capture("rsvp_submitted", { status, success: false, eventSlug: inv.slug });
          return;
        }
        const saved = await res.json().catch(() => null);
        setWhatsappReplyComing(saved?.whatsappReply === "SENDING");
        // What the server kept, for the confirmed screen and "Alterar".
        if (saved && ("companionNames" in saved || "attendingCount" in saved)) {
          setGuest({ ...guest, companionNames: saved.companionNames ?? null, attendingCount: saved.attendingCount ?? null });
        }
      } catch {
        setRsvpError("Ocorreu um erro ao guardar a sua confirmação. Por favor, tente novamente.");
        if (posthog.__loaded) posthog.capture("rsvp_submitted", { status, success: false, eventSlug: inv.slug });
        return;
      }
      if (posthog.__loaded) posthog.capture("rsvp_submitted", { status, success: true, eventSlug: inv.slug });
    }
    setRsvpStatus(status);
    setRsvpDone(true);
  };

  const getOrderedSections = () => {
    // A birthday has no couple section (src/lib/invitation-types.ts).
    const list: string[] = birthday ? ['hero'] : ['hero', 'couple-intro'];

    if (inv.showStory) list.push('story');
    if (inv.showProgram && inv.programItems && inv.programItems.length > 0) list.push('program');
    if (inv.showGallery && inv.galleryImages && inv.galleryImages.length > 0) list.push('gallery');
    if (inv.showVideo && inv.videoUrl) list.push('video');
    list.push('rsvp');
    if (inv.showGuestbook) list.push('messages');
    if (inv.showRegistry) list.push('registry');

    return list;
  };

  const scrollToNextFrom = (currentId: string) => {
    const sections = getOrderedSections();
    const currentIndex = sections.indexOf(currentId);
    if (currentIndex !== -1 && currentIndex < sections.length - 1) {
      const nextId = sections[currentIndex + 1];
      const target = document.getElementById(nextId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const scrollToHero = () => {
    document.getElementById('hero')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToNext = () => {
    const sections = getOrderedSections();
    if (sections.includes('couple-intro')) {
      document.getElementById('couple-intro')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      scrollToNextFrom('hero');
    }
  };

  const renderScrollButton = (currentId: string) => {
    const sections = getOrderedSections();
    const currentIndex = sections.indexOf(currentId);
    if (currentIndex === -1 || currentIndex === sections.length - 1) {
      return null;
    }
    return (
      <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
        <button
          onClick={() => scrollToNextFrom(currentId)}
          className="scroll-btn"
          aria-label="Ver mais detalhes"
          style={{
            display: "flex",
            alignItems: "center",
            opacity: 0.5,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: c.primary,
            padding: 0,
            margin: "1.5rem 0",
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
        </button>
      </div>
    );
  };


  // ── Main Layout ──────────────────────────────────────────────────────────

  return (
    <InviteLayoutContext.Provider value={layout}>
      {/* Decorative fonts used only on the invite page — loaded here to avoid polluting global CSS.
          Caveat (handwriting) only when the couple's note, the calendar's countdown or the wax-seal cover uses it. */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href={`https://fonts.googleapis.com/css2?family=Alex+Brush&family=Great+Vibes${inv.coupleNote?.trim() || inv.dateStyle === "calendar" || inv.splashStyle === "seal" ? "&family=Caveat:wght@500;700" : ""}&display=swap`}
      />
    <div style={{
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
      {decoration === "balloons" && <FloatingBalloons primary={c.primary} secondary={c.secondary} zIndex={-1} />}
      {(inv.specialEffect || tmpl.styles.specialEffect) && (inv.specialEffect !== 'none') && <SpecialEffects type={inv.specialEffect || tmpl.styles.specialEffect || 'none'} color={c.primary} />}

      <InviteNavigation
        isOpened={isOpened}
        c={c}
        theme={theme}
        setTheme={setTheme}
        activeSections={getOrderedSections()}
        tracking={tracking}
        storyLabel={birthday ? "História" : "Casal"}
      />

      <Splash
        isOpened={isOpened}
        isClosing={isClosing}
        envelopeState={envelopeState}
        inv={inv}
        theme={theme}
        c={c}
        f={f}
        handleOpenInvite={handleOpenInvite}
        sanitizeText={sanitizeText}
        formatDate={formatDate}
        guestName={guest?.name}
        guestCount={guest?.count}
        decoration={decoration}
      />

      {revealing && (
        <CoverPhotoReveal inv={inv} c={c} f={f} theme={theme} formatDate={formatDate} onDone={() => setRevealing(false)} />
      )}

      {/* Main Content */}
      <div className="anim-up" style={{ display: isOpened ? "block" : "none", opacity: isOpened ? 1 : 0, transition: "opacity 0.5s" }}>
        {/* Back button - Only show for the invite owner */}
        {isOwner && (
          <div style={{ position: "fixed", top: "1.5rem", left: "1.5rem", zIndex: 50 }}>
            <Link href={`/dashboard/${id}`} style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.2rem", borderRadius: "999px", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(10px)", border: `1px solid ${c.primary}40`, color: c.text, textDecoration: "none", fontSize: "0.9rem", fontWeight: 600, touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
              <ArrowLeft size={15} /> Início
            </Link>
          </div>
        )}

        {demoSlug && (() => {
          // On a couple's own instance the owner copies the demo straight
          // into a new draft invitation; on the brand site (no owner, no DB)
          // the same button asks us for this model instead.
          const style: React.CSSProperties = { display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.2rem", borderRadius: "999px", background: c.primary, color: "#fff", textDecoration: "none", fontSize: "0.9rem", fontWeight: 600, boxShadow: `0 4px 18px ${c.primary}50`, touchAction: "manipulation", WebkitTapHighlightColor: "transparent" };
          if (isBrandSite(instance.mode)) {
            const href = buildSalesContactUrl(instance.sales, `Olá! Gostaria do modelo ${tmpl.name} (${demoSlug}) para o nosso casamento.`);
            if (!href) return null;
            return (
              <div style={{ position: "fixed", top: "1.5rem", right: "1.5rem", zIndex: 50 }}>
                <a href={href} target="_blank" rel="noopener noreferrer" style={style} onClick={() => trackSalesContact("demo", { demoSlug, templateId: tmpl.id })}>
                  <Heart size={15} /> Quero Este Modelo
                </a>
              </div>
            );
          }
          return (
            <div style={{ position: "fixed", top: "1.5rem", right: "1.5rem", zIndex: 50 }}>
              <Link href={`/dashboard/new/from-demo/${demoSlug}`} style={style}>
                <Copy size={15} /> Usar Este Modelo
              </Link>
            </div>
          );
        })()}

        <div style={{ position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)", width: 600, height: 600, background: `radial-gradient(circle, ${c.primary}15, transparent 70%)`, borderRadius: "50%", pointerEvents: "none", zIndex: 0 }} />

        <main className="invite-main" style={{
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
            onScrollNext={scrollToHero}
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
                hidePortrait={birthday && layout === "regal"}
              />

              {/* Couple Intro / Scrollytelling — the component renders its own <section id="couple-intro"> with height: 100vh. Weddings only. */}
              {!birthday && (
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

              {/* Gallery */}
              {inv.showGallery && inv.galleryImages?.length > 0 && (
                <section id="gallery" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: "4rem 1.5rem", boxSizing: "border-box" }}>
                  {inv.galleryTitle && inv.galleryTitle.trim() !== "" && (
                    <SectionTitle title={inv.galleryTitle} colors={c} fonts={f} />
                  )}

                  {/* Layout Switcher */}
                  {(!inv.galleryLayout || inv.galleryLayout === 'grid') && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem", width: "100%" }}>
                      {inv.galleryImages.map((img, i) => (
                        <div
                          key={i}
                          {...galleryPhotoProps(i)}
                          className="gallery-grid-item"
                          style={{ position: "relative", aspectRatio: "1", borderRadius: "1.5rem", overflow: "hidden", border: `1px solid ${c.primary}10`, cursor: "zoom-in" }}
                        >
                          <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
                          {img.caption && (
                            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "1.5rem 1rem 0.75rem", background: "linear-gradient(to top, rgba(0,0,0,0.65), transparent)", color: "white", fontSize: "0.85rem", textAlign: "center" }}>
                              {img.caption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {inv.galleryLayout === 'carousel' && (
                    <div style={{ position: "relative", width: "100%", padding: "1rem 0" }}>
                      <div className="carousel-track no-scrollbar">
                        {inv.galleryImages.map((img, i) => (
                          <div
                            key={i}
                            {...galleryPhotoProps(i)}
                            className="carousel-card"
                            style={{ position: "relative" }}
                          >
                            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
                            {img.caption && (
                              <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "1.5rem 1rem 0.75rem", background: "linear-gradient(to top, rgba(0,0,0,0.65), transparent)", color: "white", fontSize: "0.85rem", textAlign: "center" }}>
                                {img.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <div style={{ textAlign: "center", marginTop: "1rem", color: c.muted, fontSize: "0.8rem", fontStyle: "italic" }}>
                        ← Deslize para ver mais →
                      </div>
                    </div>
                  )}

                  {inv.galleryLayout === 'masonry' && (
                    <div style={{ columnCount: 3, columnGap: "1.5rem", width: "100%" }} className="masonry-gallery">
                      {inv.galleryImages.map((img, i) => (
                        <div
                          key={i}
                          {...galleryPhotoProps(i)}
                          style={{
                            position: "relative",
                            marginBottom: "1.5rem",
                            breakInside: "avoid",
                            borderRadius: "1.5rem",
                            overflow: "hidden",
                            cursor: "zoom-in",
                            boxShadow: "0 10px 30px rgba(0,0,0,0.05)"
                          }}
                        >
                          <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ width: "100%", display: "block" }} alt={img.caption || ""} />
                          {img.caption && (
                            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "1.5rem 1rem 0.75rem", background: "linear-gradient(to top, rgba(0,0,0,0.65), transparent)", color: "white", fontSize: "0.85rem", textAlign: "center" }}>
                              {img.caption}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {inv.galleryLayout === 'stacked' && (
                    <div className="polaroid-grid">
                      {inv.galleryImages.map((img, i) => (
                        <div
                          key={i}
                          {...galleryPhotoProps(i)}
                          className="polaroid-card"
                        >
                          <div style={{ width: "100%", height: "85%", overflow: "hidden", marginBottom: "0.5rem" }}>
                            <SmallPhoto src={img.url} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: photoPosition(img.focus) }} alt={img.caption || ""} />
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "#666", textAlign: "center", fontFamily: "var(--serif)" }}>{img.caption || "Momentos Especiais"}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {renderScrollButton('gallery')}
                </section>
              )}

              {/* Video */}
              {inv.showVideo && inv.videoUrl && (
                <section id="video" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: 800, padding: "4rem 1.5rem", boxSizing: "border-box" }}>
                  <SectionTitle title={videoTitle(type)} colors={c} fonts={f} />
                  <div className="glass" style={{ padding: "1rem", borderRadius: "2rem", overflow: "hidden", background: c.card, border: `1px solid ${c.primary}15`, width: "100%" }}>
                    <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", borderRadius: "1.25rem", overflow: "hidden", background: "black" }}>
                      {inv.videoUrl.includes("youtube.com") || inv.videoUrl.includes("youtu.be") ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${inv.videoUrl.split('v=')[1]?.split('&')[0] || inv.videoUrl.split('/').pop()}`}
                          title="Wedding Video"
                          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : inv.videoUrl.includes("vimeo.com") ? (
                        <iframe
                          src={`https://player.vimeo.com/video/${inv.videoUrl.split('/').pop()}`}
                          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={inv.videoUrl}
                          controls
                          playsInline
                          className="anim-scale"
                          // The poster is the cover photo, so crop it (and the video) at the cover's point.
                          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }}
                          poster={inv.splashImage || undefined}
                        />
                      )}
                    </div>
                  </div>
                  {renderScrollButton('video')}
                </section>
              )}

              {/* RSVP */}
              {rsvpError && (
                <div style={{
                  margin: "0 1.5rem 1rem",
                  padding: "0.85rem 1.25rem",
                  borderRadius: "1rem",
                  background: "rgba(239,68,68,0.1)",
                  border: "1px solid rgba(239,68,68,0.3)",
                  color: "#EF4444",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                  lineHeight: 1.5,
                }}>
                  {rsvpError}
                </div>
              )}
              <RsvpSection
                inv={inv}
                guest={guest ?? demoRsvpGuest(inv)}
                c={c}
                f={f}
                rsvpDone={rsvpDone}
                rsvpStatus={rsvpStatus}
                whatsappReplyComing={whatsappReplyComing}
                setRsvpDone={setRsvpDone}
                handleRSVP={handleRSVP}
                isRsvpDeadlinePassed={isRsvpDeadlinePassed}
                getRsvpDeadlineText={getRsvpDeadlineText}
                renderScrollButton={renderScrollButton}
              />

              {closingAboveMessages && closingPhoto}

              {/* Guestbook */}
              {inv.showGuestbook && (
                <div id="messages" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "3rem 1.5rem", boxSizing: "border-box" }}>
                  <Guestbook invitationId={id} colors={c} fonts={f} predefinedAuthor={guest?.name} title={inv.messagesTitle || "Felicitações"} guestId={guestId} invitationType={type} />
                  {renderScrollButton('messages')}
                </div>
              )}

              {/* Registry */}
              {inv.showRegistry && (
                <div id="registry" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "3rem 1.5rem", boxSizing: "border-box" }}>
                  <Registry inv={inv} colors={c} fonts={f} title={inv.registryTitle || "Lista de Presentes"} />
                </div>
              )}
              <CoupleNote note={inv.coupleNote} signature={birthday ? (inv.hostsLine?.trim() || formatCoupleFirstNames(inv)) : formatCoupleFirstNames(inv)} label={noteLabel(type)} c={c} />
              {!closingAboveMessages && closingPhoto}
            </>

        </main>

        <InviteFooter colors={c} source={demoSlug ? "demo" : "invite"} tracking={tracking} />
      </div>

      {/* Background Music Player */}
      {isOpened && inv.musicUrl && inv.musicUrl !== "none" && <MusicPlayer url={inv.musicUrl} color={c.primary} forcePlay={isOpened} lyrics={inv.lyrics} tracking={tracking} />}

      {/* Seating "reveal" — a floating button/modal, not a scrollable page
          section: nothing to show until a specific guest is identified. */}
      {isOpened && inv.showSeating && (
        <SeatingRevealButton hosts={birthday ? "quem convida" : "os noivos"} invitationId={id} colors={c} fonts={f} showSeatMap={!!inv.showSeatMap} revealDate={inv.seatingRevealDate} revealNote={inv.seatingRevealNote} registry={inv.showRegistry ? { revealDate: inv.registryRevealDate } : undefined} guest={guest} title={inv.seatingTitle || "Mapa de Mesas"} tracking={tracking} />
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
    </InviteLayoutContext.Provider>
  );
}
