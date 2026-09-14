"use client";
import { useEffect, useState } from "react";
import { Heart, ArrowLeft, Lock } from "lucide-react";
import Link from "next/link";
import { saveGuest, DEMO_ID, type Invitation, type Guest } from "@/lib/invitations";
import { getTemplate, type Template } from "@/lib/templates";
import { formatDate } from "@/lib/date-utils";

// Extracted Components
import SectionTitle from "@/components/invite/SectionTitle";
import MusicPlayer from "@/components/invite/MusicPlayer";
import Guestbook from "@/components/invite/Guestbook";
import SeatingChart from "@/components/invite/SeatingChart";
import Registry from "@/components/invite/Registry";
import SpecialEffects from "@/components/invite/SpecialEffects";
import ScrollytellingCouple from "@/components/invite/ScrollytellingCouple";
import Splash from "@/components/invite/Splash";
import InviteNavigation from "@/components/invite/InviteNavigation";
import GalleryLightbox from "@/components/invite/GalleryLightbox";
import InviteHero from "@/components/invite/InviteHero";
import ParentName from "@/components/invite/ParentName";
import StorySection from "@/components/invite/StorySection";
import ProgramSection from "@/components/invite/ProgramSection";
import RsvpSection from "@/components/invite/RsvpSection";
import "./invite.css";


interface InviteClientProps {
  initialInvitation: Invitation;
  guestId?: string;
  isOwner?: boolean;
}

export default function InviteClient({ initialInvitation, guestId, isOwner = false }: InviteClientProps) {
  const id = initialInvitation.id;
  const [inv, setInv] = useState<Invitation>(initialInvitation);
  const [tmpl, setTmpl] = useState<Template>(() => getTemplate(initialInvitation.templateId || "onyx"));
  const [guest, setGuest] = useState<Guest | null>(null);
  const [rsvpDone, setRsvpDone] = useState(false);
  const [rsvpStatus, setRsvpStatus] = useState<'CONFIRMED' | 'DECLINED' | null>(null);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [isOpened, setIsOpened] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [selectedImg, setSelectedImg] = useState<number | null>(null);
  const [envelopeState, setEnvelopeState] = useState<'closed' | 'opening' | 'open' | 'slid-out'>('closed');
  const [isTestGuest, setIsTestGuest] = useState(false);

  const sanitizeText = (text: string | null | undefined, fallback: string = ""): string => {
    if (!text) return fallback;
    return text.trim() || fallback;
  };

  const handleOpenInvite = () => {
    // Mark as opened for this session so returning visitors skip the splash
    try { sessionStorage.setItem(`inv_opened_${id}`, "1"); } catch {}

    if (inv?.splashStyle === 'clean' || inv?.splashStyle === 'hero' || inv?.splashStyle === 'gatefold') {
      setIsClosing(true);
      setTimeout(() => {
        setIsOpened(true);
      }, 800);
      return;
    }

    if (envelopeState !== 'closed') return;
    setEnvelopeState('opening');
    setTimeout(() => {
      setEnvelopeState('open');
      setTimeout(() => {
        setEnvelopeState('slid-out');
        setIsClosing(true);
        setTimeout(() => {
          setIsOpened(true);
        }, 800);
      }, 900);
    }, 700);
  };

  useEffect(() => {
    if (inv?.showSplash === false) {
      setIsOpened(true);
      return;
    }
    // Session skip for returning guests
    try {
      if (sessionStorage.getItem(`inv_opened_${id}`)) {
        setIsOpened(true);
      }
    } catch (e) {}
  }, [inv?.showSplash, id]);

  // Lock scroll while splash is visible
  useEffect(() => {
    if (!isOpened) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpened]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => tmpl.category === 'Dark' ? 'dark' : 'light');

  useEffect(() => {
    async function load() {
      // Set values based on current initialInvitation if it changes
      if (!initialInvitation.galleryImages) initialInvitation.galleryImages = [];
      if (!initialInvitation.programItems) initialInvitation.programItems = [];
      setInv(initialInvitation);
      const t = getTemplate(initialInvitation.templateId || "onyx");
      setTmpl(t);

      if (guestId && initialInvitation.id) {
        // Fetch only this specific guest — avoids loading the full list client-side
        try {
          const res = await fetch(`/api/guests/${guestId}`);
          if (res.ok) {
            const g: Guest = await res.json();
            setGuest(g);
            if (g.status === "CONFIRMED" || g.status === "DECLINED") {
              setRsvpDone(true);
              setRsvpStatus(g.status as 'CONFIRMED' | 'DECLINED');
            }
          }
        } catch {
          // Guest fetch failed silently — RSVP will still work via the API
        }

        // Identify test guest via dedicated server check (avoids fetching all guests)
        try {
          const testRes = await fetch(`/api/guests/${guestId}/is-test`);
          if (testRes.ok) {
            const { isTest } = await testRes.json();
            setIsTestGuest(!!isTest);
          }
        } catch {
          // Silently ignore — non-critical path
        }
      }
    }
    load();
  }, [initialInvitation, guestId]);

  if (!inv || !tmpl) return null;

  const getColors = () => {
    const base = { ...tmpl.colors };
    // Apply custom color overrides
    if (inv.customColors) {
      if (inv.customColors.primary) base.primary = inv.customColors.primary;
      if (inv.customColors.secondary) base.secondary = inv.customColors.secondary;
      if (inv.customColors.bg) base.bg = inv.customColors.bg;
      if (inv.customColors.card) base.card = inv.customColors.card;
      if (inv.customColors.text) base.text = inv.customColors.text;
      if (inv.customColors.muted) base.muted = inv.customColors.muted;
    }

    if (theme === 'light' && tmpl.category === 'Dark' && !inv.customColors?.bg) {
      return { ...base, bg: '#FFFFFF', card: '#F5F5F5', text: '#000000', muted: '#666666' };
    }
    if (theme === 'dark' && tmpl.category !== 'Dark' && !inv.customColors?.bg) {
      return { ...base, bg: '#0A0A0A', card: '#141414', text: '#FFFFFF', muted: '#A0A0A0' };
    }
    return base;
  };

  const c = getColors();
  const f = {
    heading: tmpl.fonts.heading,
    body: tmpl.fonts.body
  };
  const s = {
    photoShape: inv.photoShape || tmpl.styles.photoShape,
    borderStyle: inv.borderStyle || tmpl.styles.borderStyle
  };

  const shouldBlock = !inv.isPaid && !isOwner && !isTestGuest;

  const hasBrideParents = !!(inv.brideMother || inv.brideFather);
  const hasGroomParents = !!(inv.groomMother || inv.groomFather);
  const hasParentsDisplay = (inv.showParents !== false) && (hasBrideParents || hasGroomParents);

  const isRsvpDeadlinePassed = () => {
    if (!inv) return false;
    if (inv.id === DEMO_ID) return false;

    let deadline: Date | null = null;
    if (inv.rsvpDeadlineDate) {
      deadline = new Date(inv.rsvpDeadlineDate);
    } else if (inv.eventDate) {
      const eventDate = new Date(inv.eventDate);
      deadline = new Date(eventDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    if (!deadline) return false;
    return new Date() > deadline;
  };

  const getRsvpDeadlineText = () => {
    if (!inv) return "";
    let deadline: Date | null = null;
    if (inv.rsvpDeadlineDate) {
      deadline = new Date(inv.rsvpDeadlineDate);
    } else if (inv.eventDate) {
      const eventDate = new Date(inv.eventDate);
      deadline = new Date(eventDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    if (!deadline) return "";
    return deadline.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const handleRSVP = async (status: 'CONFIRMED' | 'DECLINED') => {
    setRsvpError(null);
    if (!inv?.isPaid && !isTestGuest) {
      setRsvpError("O convite encontra-se com o pagamento pendente. Por favor, contacte os noivos.");
      return;
    }
    if (isRsvpDeadlinePassed()) {
      setRsvpError("O período de confirmação de presença (RSVP) já terminou.");
      return;
    }
    if (guestId && guest) {
      const updated = await saveGuest({ ...guest, status });
      if (!updated) {
        setRsvpError("Ocorreu um erro ao guardar a sua confirmação. Por favor, tente novamente.");
        return;
      }
    }
    setRsvpStatus(status);
    setRsvpDone(true);
  };

  const getOrderedSections = () => {
    const list: string[] = ['hero'];

    if (!shouldBlock) {
      list.push('couple-intro');
      if (inv.showStory) list.push('story');
      if (inv.showProgram && inv.programItems && inv.programItems.length > 0) list.push('program');
      if (inv.showGallery && inv.galleryImages && inv.galleryImages.length > 0) list.push('gallery');
      if (inv.showVideo && inv.videoUrl) list.push('video');
      list.push('rsvp');
      if (inv.showGuestbook) list.push('messages');
      if (inv.showSeating) list.push('seating');
      if (inv.showRegistry) list.push('registry');
    }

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

  const renderScrollButton = (currentId: string, label: string = "Ver mais detalhes") => {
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
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.25rem",
            opacity: 0.6,
            background: "none",
            border: "none",
            cursor: "pointer",
            color: c.muted,
            fontFamily: "inherit",
            padding: 0,
            marginTop: "2rem",
            marginBottom: "0.5rem",
          }}
        >
          <span style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.muted, fontWeight: 700 }}>{label}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "0.25rem", color: c.primary, animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
        </button>
      </div>
    );
  };


  // ── Main Layout ──────────────────────────────────────────────────────────

  return (
    <>
      {/* Decorative fonts used only on the invite page — loaded here to avoid polluting global CSS */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Great+Vibes&display=swap"
      />
    <div style={{
      minHeight: "100vh",
      width: "100%",
      overflowX: "hidden",
      backgroundColor: c.bg,
      color: c.text,
      fontFamily: `'${f.body}', sans-serif`,
      backgroundImage: inv.templateId === 'vitana' ? `url("https://www.transparenttextures.com/patterns/natural-paper.png")` : 'none',
      backgroundAttachment: "fixed"
    }}>
      {(inv.specialEffect || tmpl.styles.specialEffect) && (inv.specialEffect !== 'none') && <SpecialEffects type={inv.specialEffect || tmpl.styles.specialEffect || 'none'} color={c.primary} />}

      {/* Test Mode Floating Banner */}
      {isTestGuest && isOpened && (
        <div style={{
          position: "fixed",
          top: "1.5rem",
          left: "50%",
          transform: "translateX(-50%)",
          background: "rgba(10, 10, 10, 0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: `1.5px solid ${c.primary}40`,
          color: "#ffffff",
          padding: "0.5rem 1.25rem",
          borderRadius: "999px",
          fontSize: "0.75rem",
          fontWeight: 700,
          zIndex: 99999,
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
          display: "flex",
          alignItems: "center",
          gap: "0.6rem",
          whiteSpace: "nowrap",
          animation: "fadeIn 0.5s ease-out forwards"
        }}>
          <span style={{ display: "inline-flex", width: 6, height: 6, borderRadius: "50%", background: c.primary, boxShadow: `0 0 10px ${c.primary}` }} />
          <span>Modo de Teste: A simular como <strong style={{ color: c.primary }}>{guest?.name}</strong></span>
        </div>
      )}

      <InviteNavigation
        shouldBlock={shouldBlock}
        isOpened={isOpened}
        c={c}
        theme={theme}
        setTheme={setTheme}
        activeSections={getOrderedSections()}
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
      />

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

        <div style={{ position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)", width: 600, height: 600, background: `radial-gradient(circle, ${c.primary}15, transparent 70%)`, borderRadius: "50%", pointerEvents: "none", zIndex: 0 }} />

        <main className="invite-main" style={{
          position: "relative",
          zIndex: 1,
          maxWidth: '1000px',
          margin: "0 auto",
        }}>

          {/* Welcome Header */}
          <div style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "4rem 1.5rem 6rem",
            boxSizing: "border-box",
            position: "relative",
            width: "100%",
            textAlign: "center"
          }}>
            {guest && (
              <div style={{ display: "inline-block", padding: "0.5rem 1.5rem", borderRadius: "999px", background: `${c.primary}15`, border: `1px solid ${c.primary}30`, color: c.primary, fontWeight: 700, fontSize: "0.9rem" }}>
                Olá, {guest.name}!
              </div>
            )}

            <div style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: "100%",
              margin: "auto 0"
            }}>
              {hasParentsDisplay && (
                <div style={{ marginBottom: "3rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem", opacity: 0.95, width: "100%" }}>
                  <p style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.primary, margin: "0 0 0.5rem 0", fontWeight: 700 }}>
                    {inv.parentsText || "Com a bênção de Deus"}
                  </p>
                  {/* Parents grid: mother bride | mother groom / father bride | father groom */}
                  <div className="parent-blessings-grid" style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.5rem 1.5rem",
                    width: "100%",
                    maxWidth: "560px",
                    margin: "0 auto",
                    color: c.text,
                    fontFamily: `'${f.heading}', serif`,
                    fontSize: "clamp(0.82rem, 3.2vw, 1.1rem)",
                    fontWeight: 600,
                    lineHeight: 1.35,
                    textAlign: "center",
                  }}>
                    {/* Row 1: mothers */}
                    <div><ParentName name={inv.brideMother} colors={c} /></div>
                    <div><ParentName name={inv.groomMother} colors={c} /></div>
                    {/* Row 2: fathers (only rendered when at least one exists) */}
                    {(inv.brideFather || inv.groomFather) && (
                      <>
                        <div><ParentName name={inv.brideFather} colors={c} /></div>
                        <div><ParentName name={inv.groomFather} colors={c} /></div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {inv.welcomeText && inv.welcomeText.trim() !== "" && (
                <p style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.4em", color: c.muted, marginBottom: "2rem" }}>{sanitizeText(inv.welcomeText)}</p>
              )}
              {inv.eventTitle && inv.eventTitle.trim() !== "" && (
                <>
                  <h1 style={{ fontFamily: `'Alex Brush', 'Great Vibes', cursive`, fontSize: "clamp(3.8rem, 11vw, 6.5rem)", fontWeight: 400, lineHeight: 1.1, margin: "0.5rem 0 1rem", color: c.primary }}>{inv.eventTitle}</h1>
                  {hasParentsDisplay && (
                    <p style={{ fontSize: "1.1rem", fontWeight: 600, fontStyle: "italic", color: c.muted, marginTop: "0.5rem", letterSpacing: "0.1em" }}>dos seus filhos</p>
                  )}
                </>
              )}
            </div>

            <button
              onClick={scrollToHero}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "0.25rem",
                opacity: 0.6,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: c.muted,
                fontFamily: "inherit",
                padding: 0,
                marginTop: "auto",
                paddingTop: "2rem"
              }}
            >
              <span style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.muted, fontWeight: 700 }}>Ver os noivos</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "0.25rem", color: c.primary, animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
            </button>
          </div>

          {/* ── Sections (only shown when not blocked) ── */}
          {!shouldBlock ? (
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
              />

              {/* Couple Intro / Scrollytelling — the component renders its own <section id="couple-intro"> with height: 100vh */}
              <ScrollytellingCouple
                colors={c}
                fonts={f}
                title={inv.coupleTitle}
                subtitle={inv.coupleSubtitle}
                onScrollNext={() => scrollToNextFrom('couple-intro')}
              />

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
                          onClick={() => setSelectedImg(i)}
                          className="gallery-grid-item"
                          style={{ position: "relative", aspectRatio: "1", borderRadius: "1.5rem", overflow: "hidden", border: `1px solid ${c.primary}10`, cursor: "zoom-in" }}
                        >
                          <img src={img.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={img.caption || ""} />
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
                            onClick={() => setSelectedImg(i)}
                            className="carousel-card"
                            style={{ position: "relative" }}
                          >
                            <img src={img.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={img.caption || ""} />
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
                          onClick={() => setSelectedImg(i)}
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
                          <img src={img.url} style={{ width: "100%", display: "block" }} alt={img.caption || ""} />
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
                          onClick={() => setSelectedImg(i)}
                          className="polaroid-card"
                        >
                          <div style={{ width: "100%", height: "85%", overflow: "hidden", marginBottom: "0.5rem" }}>
                            <img src={img.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt={img.caption || ""} />
                          </div>
                          <div style={{ fontSize: "0.7rem", color: "#666", textAlign: "center", fontFamily: "var(--serif)" }}>{img.caption || "Momentos Especiais"}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {renderScrollButton('gallery', inv.showVideo ? 'Ver Vídeo' : 'Confirmar Presença')}
                </section>
              )}

              {/* Video */}
              {inv.showVideo && inv.videoUrl && (
                <section id="video" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: 800, padding: "4rem 1.5rem", boxSizing: "border-box" }}>
                  <SectionTitle title="Vídeo do Casal" colors={c} fonts={f} />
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
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          poster={inv.splashImage || undefined}
                        />
                      )}
                    </div>
                  </div>
                  {renderScrollButton('video', 'Confirmar Presença')}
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
                c={c}
                f={f}
                isTestGuest={isTestGuest}
                rsvpDone={rsvpDone}
                rsvpStatus={rsvpStatus}
                setRsvpDone={setRsvpDone}
                handleRSVP={handleRSVP}
                isRsvpDeadlinePassed={isRsvpDeadlinePassed}
                getRsvpDeadlineText={getRsvpDeadlineText}
                renderScrollButton={renderScrollButton}
              />

              {/* Guestbook */}
              {inv.showGuestbook && (
                <div id="messages" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "3rem 1.5rem", boxSizing: "border-box" }}>
                  <Guestbook invitationId={id} colors={c} fonts={f} predefinedAuthor={guest?.name} title={inv.messagesTitle || "Felicitações"} isPaid={inv.isPaid || isTestGuest} guestId={guestId} />
                  {renderScrollButton('messages', inv.showSeating ? 'Mapa de Mesas' : 'Lista de Presentes')}
                </div>
              )}

              {/* Seating Chart */}
              {inv.showSeating && (
                <div id="seating" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "3rem 1.5rem", boxSizing: "border-box" }}>
                  <SeatingChart invitationId={id} colors={c} fonts={f} revealDate={inv.seatingRevealDate} guest={guest} title={inv.seatingTitle || "Mapa de Mesas"} />
                  {renderScrollButton('seating', 'Lista de Presentes')}
                </div>
              )}

              {/* Registry */}
              {inv.showRegistry && (
                <div id="registry" style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "3rem 1.5rem", boxSizing: "border-box" }}>
                  <Registry inv={inv} colors={c} fonts={f} title={inv.registryTitle || "Lista de Presentes"} predefinedGuestName={guest?.name} isOwner={isOwner} isPaid={inv.isPaid || isTestGuest} guestId={guestId} />
                </div>
              )}
            </>
          ) : (
            /* ── Blocked State: Payment Pending ── */
            <section style={{
              minHeight: "80vh",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              width: "100%",
              maxWidth: 600,
              margin: "0 auto",
              padding: "4rem 1.5rem",
              boxSizing: "border-box",
              textAlign: "center",
              position: "relative",
              zIndex: 10
            }}>
              <div style={{
                background: theme === 'dark' ? 'rgba(20, 20, 20, 0.65)' : 'rgba(255, 255, 255, 0.65)',
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                border: `1.5px solid ${c.primary}30`,
                borderRadius: "2.5rem",
                padding: "3.5rem 2.5rem",
                boxShadow: theme === 'dark' ? "0 30px 60px rgba(0,0,0,0.5)" : "0 30px 60px rgba(0,0,0,0.06)",
                width: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1.75rem",
                animation: "fade-in 0.8s ease-out"
              }}>
                <div style={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  background: `${c.primary}15`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: `1.5px solid ${c.primary}40`,
                  color: c.primary,
                  boxShadow: `0 10px 25px ${c.primary}15`,
                  animation: "pulse 2s infinite"
                }}>
                  <Lock size={32} />
                </div>

                <h2 style={{
                  fontFamily: `'${f.heading}', serif`,
                  fontSize: "2rem",
                  color: c.primary,
                  margin: 0,
                  fontWeight: 700,
                  letterSpacing: "0.02em"
                }}>
                  Ativação Pendente
                </h2>

                <p style={{
                  fontSize: "1.05rem",
                  lineHeight: 1.7,
                  color: c.text,
                  opacity: 0.95,
                  margin: 0,
                  fontWeight: 500
                }}>
                  Este convite digital premium está a aguardar ativação.
                </p>
                <p style={{
                  fontSize: "0.95rem",
                  lineHeight: 1.6,
                  color: c.muted,
                  margin: 0
                }}>
                  Por favor, volte a aceder mais tarde ou contacte o casal para mais informações sobre a ativação.
                </p>
              </div>
            </section>
          )}

        </main>

        <footer style={{
          marginTop: "3rem",
          padding: "3rem 1.5rem 4rem",
          borderTop: `1px solid ${c.primary}15`,
          textAlign: "center",
          color: c.muted,
          fontSize: "0.8rem",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1.25rem"
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "2.5rem",
            height: "2.5rem",
            borderRadius: "50%",
            background: `${c.primary}08`,
            border: `1px solid ${c.primary}15`
          }}>
            <Heart size={14} color={c.primary} fill={c.primary} style={{ animation: "pulse 2s infinite" }} />
          </div>
          <div style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.35rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            fontSize: "0.72rem",
            fontWeight: 600
          }}>
            <div style={{ color: c.text }}>
              © {new Date().getFullYear()} <span style={{ color: c.primary, fontWeight: 800 }}>Vitana.rsvp</span>
            </div>
            <div style={{ color: c.muted, fontSize: "0.65rem", fontWeight: 500, letterSpacing: "0.06em" }}>
              Feito com ❤ em Moçambique
            </div>
          </div>
        </footer>
      </div>

      {/* Background Music Player */}
      {isOpened && inv.musicUrl && inv.musicUrl !== "none" && <MusicPlayer url={inv.musicUrl} color={c.primary} forcePlay={isOpened} />}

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
    </>
  );
}
