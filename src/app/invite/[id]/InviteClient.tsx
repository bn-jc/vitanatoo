"use client";
import { useEffect, useState } from "react";
import { Heart, Calendar, MapPin, ArrowLeft, Clock, History, Image as ImgIcon, Video, BookOpen, Music, Pause, Play, Search, Table as TableIcon, Copy, Gift, Sun, Moon, X, ChevronLeft, ChevronRight, Check, Lock } from "lucide-react";
import Link from "next/link";
import { getGuests, saveGuest, DEMO_ID, type Invitation, type Guest } from "@/lib/invitations";
import { getTemplate, type Template } from "@/lib/templates";
import { playChimeSound, playOpenSound } from "@/lib/audio-synth";

// Extracted Components
import SectionTitle from "@/components/invite/SectionTitle";
import MusicPlayer from "@/components/invite/MusicPlayer";
import Guestbook from "@/components/invite/Guestbook";
import SeatingChart from "@/components/invite/SeatingChart";
import Registry from "@/components/invite/Registry";
import SpecialEffects from "@/components/invite/SpecialEffects";
import ScrollytellingCouple from "@/components/invite/ScrollytellingCouple";
import Countdown from "@/components/invite/Countdown";
import Splash from "@/components/invite/Splash";
import InviteNavigation from "@/components/invite/InviteNavigation";
import GalleryLightbox from "@/components/invite/GalleryLightbox";
import InviteHero from "@/components/invite/InviteHero";

const renderParentName = (name: string | null | undefined, colors: any) => {
  if (!name) return null;
  const regex = /\(?(em mem[óo]ria)\)?/i;
  const match = name.match(regex);
  if (match) {
    const textToMute = match[0];
    const index = name.toLowerCase().indexOf(textToMute.toLowerCase());
    const mainName = name.substring(0, index).trim();
    const remaining = name.substring(index + textToMute.length).trim();
    return (
      <span>
        {mainName}
        {remaining && ` ${remaining}`}
        <span style={{ 
          fontSize: "0.55em", 
          fontWeight: 500, 
          fontStyle: "italic", 
          opacity: 0.65, 
          color: colors.muted,
          marginLeft: "0.35rem",
          letterSpacing: "0.02em",
          verticalAlign: "middle"
        }}>
          {textToMute}
        </span>
      </span>
    );
  }
  return <span>{name}</span>;
};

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
  const [isOpened, setIsOpened] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [selectedImg, setSelectedImg] = useState<number | null>(null);
  const [envelopeState, setEnvelopeState] = useState<'closed' | 'opening' | 'open' | 'slid-out'>('closed');
  const [isTestGuest, setIsTestGuest] = useState(false);

  const sanitizeText = (text: string | null | undefined, fallback: string = ""): string => {
    if (!text) return fallback;
    const cleaned = text.replace(/by\s+jinadirudwan/gi, "").replace(/jinadirudwan/gi, "").trim();
    return cleaned || fallback;
  };

  const playEntranceSound = () => {
    const sound = inv?.splashSound || 'default';
    if (sound === 'none') return;
    if (sound === 'chime') {
      playChimeSound();
      return;
    }
    if (sound === 'open') {
      playOpenSound();
      return;
    }
    // Default style-based fallback
    if (inv?.splashStyle === 'clean' || inv?.splashStyle === 'hero') {
      playChimeSound();
    } else {
      playOpenSound();
    }
  };

  const handleOpenInvite = () => {
    if (inv?.splashStyle === 'clean' || inv?.splashStyle === 'hero' || inv?.splashStyle === 'gatefold') {
      playEntranceSound();
      setIsClosing(true);
      setTimeout(() => {
        setIsOpened(true);
      }, 800);
      return;
    }

    if (envelopeState !== 'closed') return;
    playEntranceSound();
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
    }
  }, [inv?.showSplash]);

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
        const guests = await getGuests(initialInvitation.id);
        const g = guests.find(g => g.id === guestId);
        if (g) {
          setGuest(g);
          if (g.status === "CONFIRMED" || g.status === "DECLINED") {
            setRsvpDone(true);
            setRsvpStatus(g.status as 'CONFIRMED' | 'DECLINED');
          }

          // Identify test guest
          const oldestGuest = guests.length > 0 ? [...guests].sort((a, b) => {
            const t1 = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const t2 = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return t1 - t2;
          })[0] : null;

          if (oldestGuest && oldestGuest.id === g.id) {
            setIsTestGuest(true);
          }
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
    heading: inv.customFonts?.heading || tmpl.fonts.heading,
    body: inv.customFonts?.body || tmpl.fonts.body
  };
  const s = {
    photoShape: inv.photoShape || tmpl.styles.photoShape,
    layout: inv.layout || tmpl.styles.layout,
    borderStyle: inv.borderStyle || tmpl.styles.borderStyle
  };

  const shouldBlock = !inv.isPaid && !isOwner && !isTestGuest;

  const hasBrideParents = !!(inv.brideMother || inv.brideFather || inv.brideParents);
  const hasGroomParents = !!(inv.groomMother || inv.groomFather || inv.groomParents);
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
    if (!inv?.isPaid && !isTestGuest) {
      alert("O convite encontra-se com o pagamento pendente.");
      return;
    }
    if (isRsvpDeadlinePassed()) {
      alert("O período de confirmação de presença (RSVP) já terminou.");
      return;
    }
    if (guestId && guest) { 
      const updated = await saveGuest({ ...guest, status }); 
      if (!updated) {
        alert("Ocorreu um erro ao guardar a confirmação.");
        return;
      }
    }
    setRsvpStatus(status);
    setRsvpDone(true);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "Data a definir";
    return new Date(dateStr).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const getGoogleUrl = () => {
    if (!inv.eventDate) return "#";
    const date = new Date(inv.eventDate);
    const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
    const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const title = encodeURIComponent(`Casamento de ${inv.brideName} & ${inv.groomName}`);
    const location = encodeURIComponent(inv.location || "");
    const details = encodeURIComponent(`Convidamos-vos ao nosso casamento! Link: ${window.location.href}`);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startStr}/${endStr}&details=${details}&location=${location}`;
  };

  const getIcsUrl = () => {
    if (!inv.eventDate) return "#";
    const date = new Date(inv.eventDate);
    const startStr = date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
    const endStr = end.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const title = `Casamento de ${inv.brideName} & ${inv.groomName}`;
    const location = inv.location || "";
    const description = `Convidamos-vos ao nosso casamento! Link do convite: ${window.location.href}`;
    
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Vitana//NONSGML Wedding Invite//EN",
      "BEGIN:VEVENT",
      `UID:${inv.id}@vitana.rsvp`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    
    return `data:text/calendar;charset=utf-8,${encodeURIComponent(icsContent)}`;
  };

  const getOutlookUrl = () => {
    if (!inv.eventDate) return "#";
    const date = new Date(inv.eventDate);
    const startStr = date.toISOString().split(".")[0] + "Z";
    const end = new Date(date.getTime() + 6 * 60 * 60 * 1000);
    const endStr = end.toISOString().split(".")[0] + "Z";
    const title = encodeURIComponent(`Casamento de ${inv.brideName} & ${inv.groomName}`);
    const location = encodeURIComponent(inv.location || "");
    const details = encodeURIComponent(`Convidamos-vos ao nosso casamento! Link: ${window.location.href}`);
    return `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${title}&startdt=${startStr}&enddt=${endStr}&body=${details}&location=${location}`;
  };

  const getOrderedSections = () => {
    const list: string[] = ['hero'];
    
    if (!shouldBlock) {
      list.push('couple-intro');
      if (inv.showStory) list.push('story');
      if (inv.showProgram && inv.programItems && inv.programItems.length > 0) list.push('program');
      if (inv.showGallery && inv.galleryImages && inv.galleryImages.length > 0) list.push('gallery');
      if (inv.showVideo && (inv.videoUrl || inv.coupleVideoUrl)) list.push('video');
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
      <button 
        onClick={() => scrollToNextFrom(currentId)}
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
          marginTop: "3.5rem",
          marginBottom: "1rem",
          alignSelf: "center",
          transition: "opacity 0.2s"
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = "1"}
        onMouseLeave={e => e.currentTarget.style.opacity = "0.6"}
      >
        <span style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.muted, fontWeight: 700 }}>{label}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "0.25rem", color: c.primary, animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
      </button>
    );
  };



  // ── Main Layout ──────────────────────────────────────────────────────────

  return (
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
      <style>{`
        /* Hide scrollbar for Chrome, Safari and Opera */
        html {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
          scroll-snap-type: y mandatory;
          scroll-behavior: smooth;
        }
        body {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
        html::-webkit-scrollbar, body::-webkit-scrollbar {
          display: none !important;
        }
        .invite-main > div:not(.invite-sections),
        .invite-main > section,
        .invite-sections > div,
        .invite-sections > section {
          scroll-snap-align: start;
          scroll-snap-stop: always;
          margin: 0 !important;
        }
        .invite-sections > div,
        .invite-sections > section {
          padding: 2.25rem 1.5rem !important;
        }
      `}</style>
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
      />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translate(-50%, -10px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fade-out {
          from { opacity: 1; transform: scale(1); }
          to { opacity: 0; transform: scale(1.1); pointer-events: none; }
        }
        .fade-out { animation: fade-out 0.8s forwards; }

        /* ── Global Invite Layout ── */
        .invite-main {
          padding: 0;
        }
        .invite-sections {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
          width: 100%;
        }

        /* ── Hero ── */
        .invite-hero {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3rem;
          margin-bottom: 5rem;
        }
        /* ── Couple Photos Responsive Dimensions ── */
        .couple-photo-img {
          width: 280px;
          height: 360px;
          overflow: hidden;
          position: relative;
          transition: all 0.3s;
          box-shadow: 0 20px 60px rgba(0,0,0,0.1);
        }
        @media (max-width: 480px) {
          .couple-photo-img {
            width: 240px;
            height: 310px;
            max-width: 100%;
          }
        }

        /* Shape adjustments */
        .couple-photo-img.shape-circle {
          width: 280px;
          height: 280px;
          border-radius: 50%;
        }
        .couple-photo-img.shape-arch {
          border-radius: 160px 160px 0 0;
        }
        .couple-photo-img.shape-polaroid {
          width: 280px;
          height: 350px;
          padding: 16px 16px 64px;
          background: white;
          border-radius: 2px;
          box-shadow: 0 15px 40px rgba(0,0,0,0.15);
        }
        .couple-photo-img.shape-diamond {
          width: 200px;
          height: 200px;
          transform: rotate(45deg);
          border-radius: 20px;
        }
        .couple-photo-img.shape-square {
          width: 280px;
          height: 280px;
          border-radius: 1.5rem;
        }
        .couple-photo-img.shape-squircle {
          width: 280px;
          height: 280px;
          border-radius: 6rem;
        }
        .couple-photo-img.shape-heart {
          width: 280px;
          height: 280px;
          clip-path: url(#heart-clip-path);
        }

        @media (max-width: 480px) {
          .couple-photo-img {
            width: 110px;
            height: 145px;
          }
          .couple-photo-img.shape-circle {
            width: 110px;
            height: 110px;
          }
          .couple-photo-img.shape-arch {
            border-radius: 60px 60px 0 0;
          }
          .couple-photo-img.shape-polaroid {
            width: 110px;
            height: 140px;
            padding: 6px 6px 25px;
          }
          .couple-photo-img.shape-diamond {
            width: 80px;
            height: 80px;
            border-radius: 8px;
          }
          .couple-photo-img.shape-square {
            width: 110px;
            height: 110px;
            border-radius: 0.75rem;
          }
          .couple-photo-img.shape-squircle {
            width: 110px;
            height: 110px;
            border-radius: 2.5rem;
          }
          .couple-photo-img.shape-heart {
            width: 110px;
            height: 110px;
            clip-path: url(#heart-clip-path);
          }
        }

        .couple-row {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }
        .couple-photo-item { text-align: center; }
        .couple-photo-name {
          font-size: 1.5rem;
          margin-top: 1.5rem;
        }
        .couple-heart {
          width: 60px; height: 60px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; z-index: 2;
        }

        /* ── Countdown ── */
        .countdown-grid {
          display: flex;
          gap: 1.5rem;
          text-align: center;
          flex-wrap: wrap;
          justify-content: center;
        }
        .countdown-item { min-width: 70px; }
        .countdown-val { font-size: 2.5rem; font-weight: 800; }

        /* ── Story ── */
        .story-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 3rem;
          align-items: center;
          text-align: left;
        }
        .story-grid-single { grid-template-columns: 1fr; }

        /* ── Gallery: Masonry ── */
        .masonry-gallery { column-count: 3; column-gap: 1.5rem; }

        /* ── Gallery: Carousel ── */
        .carousel-track {
          display: flex;
          gap: 1.5rem;
          overflow-x: auto;
          padding: 1rem;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
        }
        .carousel-card {
          flex: 0 0 300px;
          aspect-ratio: 3/4;
          border-radius: 1.5rem;
          overflow: hidden;
          scroll-snap-align: center;
          cursor: zoom-in;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
        }

        /* ── Gallery: Polaroid ── */
        .polaroid-grid {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 2rem;
          padding: 2rem 0;
        }
        .polaroid-card {
          width: 240px;
          height: 300px;
          padding: 1rem;
          background: white;
          box-shadow: 0 20px 40px rgba(0,0,0,0.1);
          cursor: zoom-in;
          transition: transform 0.3s;
        }

        /* ── RSVP ── */
        .rsvp-card {
          background: var(--rsvp-bg);
          border-radius: 3rem;
          padding: 4rem;
          text-align: center;
          max-width: 500px;
          width: 100%;
          box-sizing: border-box;
        }

        /* ── Floating Nav ── */
        .invite-nav {
          position: fixed;
          bottom: 1.5rem;
          left: 50%;
          transform: translateX(-50%);
          z-index: 100;
          width: 95%;
          max-width: 460px;
          animation-delay: 1s;
        }
        .invite-nav-inner {
          display: flex;
          justify-content: space-around;
          align-items: center;
          padding: 0.75rem 0.5rem;
          border-radius: 1.5rem;
          box-shadow: 0 10px 40px rgba(0,0,0,0.15);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }
        .invite-nav-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
          background: none;
          border: none;
          cursor: pointer;
          padding: 0.3rem 0.75rem;
          border-radius: 0.75rem;
          transition: background 0.2s;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .invite-nav-btn:hover { background: rgba(0,0,0,0.06); }
        .invite-nav-label {
          font-size: 0.6rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        /* ── Theme toggle ── */
        .invite-theme-toggle {
          position: fixed;
          top: 1.5rem;
          right: 1.5rem;
          z-index: 1000;
        }

        @media (max-width: 480px) {
          .invite-nav {
            bottom: 1.25rem;
            width: 90%;
            max-width: 380px;
          }
          .invite-nav-inner {
            border-radius: 999px;
            padding: 0.5rem 0.35rem;
            box-shadow: 0 10px 30px rgba(0,0,0,0.12);
          }
          .invite-nav-btn {
            padding: 0.35rem 0.45rem;
            gap: 0.15rem;
            border-radius: 999px;
          }
          .invite-nav-btn svg {
            width: 16px !important;
            height: 16px !important;
          }
          .invite-nav-label { 
            font-size: 0.52rem; 
            font-weight: 700;
            letter-spacing: 0.02em;
          }
          .invite-theme-toggle {
            top: 1rem;
            right: 1rem;
          }
        }

        @media (min-width: 481px) and (max-width: 768px) {
          .invite-nav {
            bottom: 1rem;
            max-width: 420px;
          }
          .invite-nav-btn { padding: 0.25rem 0.6rem; }
        }
        .splash-title { font-size: 3.5rem; }

        /* ── Section Title ── */
        .section-title { margin-bottom: 3rem; }

        /* ═══════════════════════════════════════
           MOBILE: ≤ 480px (phones)
        ═══════════════════════════════════════ */
        @media (max-width: 480px) {
          .invite-main { padding: 0 !important; }
          .invite-sections { gap: 0 !important; }
          .invite-sections > div,
          .invite-sections > section {
            padding: 1.25rem 1rem !important;
          }

          .splash-title { font-size: 2rem !important; }

          .couple-row {
            flex-direction: row;
            justify-content: center;
            align-items: center;
            gap: 0.5rem;
            width: 100%;
          }
          .couple-heart {
            width: 32px;
            height: 32px;
            margin: 0;
          }
          .couple-heart svg {
            width: 14px !important;
            height: 14px !important;
          }
          .couple-photo-name {
            font-size: 0.9rem;
            margin-top: 0.5rem;
          }


          .countdown-grid { gap: 1rem; }
          .countdown-val { font-size: 1.8rem; }
          .countdown-item { min-width: 60px; }

          .story-grid { grid-template-columns: 1fr !important; gap: 2rem !important; }
          .story-grid .story-img { height: 260px !important; }

          .masonry-gallery { column-count: 1 !important; }

          .carousel-card { flex: 0 0 80vw; }

          .polaroid-card { width: 160px; height: 210px; }
          .polaroid-grid { gap: 1.25rem; }

          .rsvp-card { padding: 2rem 1.25rem; border-radius: 2rem; }
        }

        /* ═══════════════════════════════════════
           TABLET: 481px – 768px
        ═══════════════════════════════════════ */
        @media (min-width: 481px) and (max-width: 768px) {
          .invite-main { padding: 0 !important; }
          .invite-sections { gap: 0 !important; }

          .splash-title { font-size: 2.5rem !important; }

          .couple-row { gap: 1.5rem; }
          .couple-photo-name { font-size: 1.3rem; }

          .story-grid { grid-template-columns: 1fr !important; gap: 2.5rem !important; }
          .masonry-gallery { column-count: 2 !important; }

          .carousel-card { flex: 0 0 260px; }

          .polaroid-card { width: 190px; height: 250px; }

          .rsvp-card { padding: 2.5rem 1.5rem; }
        }

        /* ═══════════════════════════════════════
           DESKTOP: ≥ 769px — ensure nothing shrinks awkwardly
        ═══════════════════════════════════════ */
        @media (min-width: 769px) {
          .masonry-gallery { column-count: 3; }
          .carousel-card { flex: 0 0 300px; }
          .polaroid-card { width: 240px; height: 300px; }
        }


      `}</style>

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
          maxWidth: s.layout === 'magazine' ? '1280px' : '1000px', 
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
                  <div>{inv.brideMother ? renderParentName(inv.brideMother, c) : (!inv.brideFather && inv.brideParents ? renderParentName(inv.brideParents, c) : null)}</div>
                  <div>{inv.groomMother ? renderParentName(inv.groomMother, c) : (!inv.groomFather && inv.groomParents ? renderParentName(inv.groomParents, c) : null)}</div>
                  {/* Row 2: fathers (only rendered when at least one exists) */}
                  {(inv.brideFather || inv.groomFather) && (
                    <>
                      <div>{inv.brideFather ? renderParentName(inv.brideFather, c) : null}</div>
                      <div>{inv.groomFather ? renderParentName(inv.groomFather, c) : null}</div>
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
              position: "absolute", bottom: "2.5rem", left: "50%", transform: "translateX(-50%)", 
              display: "flex", flexDirection: "column", alignItems: "center", gap: "0.25rem", opacity: 0.6,
              background: "none", border: "none", cursor: "pointer", color: c.muted,
              fontFamily: "inherit", padding: 0
            }}
          >
            <span style={{ fontSize: "0.65rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.muted, fontWeight: 700 }}>Ver os noivos</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: "0.25rem", color: c.primary, animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>
        </div>

        <InviteHero
          inv={inv}
          tmpl={tmpl}
          s={s}
          c={c}
          f={f}
          formatDate={formatDate}
          scrollToNext={scrollToNext}
        />

        {/* Scrollytelling Couple Transition */}
        {!shouldBlock && (
          <ScrollytellingCouple colors={c} fonts={f} title={inv.coupleTitle} subtitle={inv.coupleSubtitle} onScrollNext={() => scrollToNextFrom('couple-intro')} />
        )}

        {/* Dynamic Sections */}
        <div className="invite-sections">
          
          {!shouldBlock ? (
            <>
              {inv.showStory && (
            <section id="story" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: 800, textAlign: "center", padding: "4rem 1.5rem", boxSizing: "border-box" }}>
              {inv.storyTitle && inv.storyTitle.trim() !== "" && (
                <SectionTitle title={inv.storyTitle} colors={c} fonts={f} />
              )}
              <div className={`story-grid${inv.storyImage ? '' : ' story-grid-single'}`}>
                {inv.storyImage && (
                  <div className="story-img" style={{ height: 400, borderRadius: "2rem", overflow: "hidden", boxShadow: "0 30px 60px rgba(0,0,0,0.15)" }}>
                    <img src={inv.storyImage || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", textAlign: "left" }}>
                  {inv.storyContent?.split('\n').filter(Boolean).map((para, i, arr) => {
                    const isFirst = i === 0;
                    const isLast = i === arr.length - 1;
                    return (
                      <p key={i} style={{ 
                        fontFamily: `'${f.heading}', Georgia, serif`, 
                        fontSize: "clamp(1.05rem, 2.8vw, 1.25rem)", 
                        lineHeight: 1.85, 
                        color: c.text, 
                        opacity: 0.88,
                        margin: 0, 
                        fontStyle: "italic",
                        letterSpacing: "0.02em"
                      }}>
                        {isFirst && `“`}{para}{isLast && `”`}
                      </p>
                    );
                  })}
                </div>
              </div>
              {renderScrollButton('story', 'Ver Cronograma')}
            </section>
          )}

          {inv.showProgram && inv.programItems?.length > 0 && (
            <section id="program" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: 800, padding: "4rem 1.5rem", boxSizing: "border-box" }}>
              {inv.programTitle && inv.programTitle.trim() !== "" && (
                <SectionTitle title={inv.programTitle} colors={c} fonts={f} />
              )}
              <div style={{ 
                display: "flex", 
                flexDirection: "column", 
                gap: "3rem",
                textAlign: inv.programAlignment || 'center',
                alignItems: (inv.programAlignment === 'left' ? 'flex-start' : inv.programAlignment === 'right' ? 'flex-end' : 'center'),
                width: "100%"
              }}>
                {inv.programItems?.map((item) => (
                  <div key={item.id} style={{ display: "flex", flexDirection: "column", alignItems: (inv.programAlignment === 'left' ? 'flex-start' : inv.programAlignment === 'right' ? 'flex-end' : 'center'), gap: "0.25rem" }}>
                    {item.location && (
                      <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.15em", color: c.primary, fontWeight: 700, marginBottom: "0.2rem" }}>
                        {item.location}
                      </div>
                    )}
                    <h3 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.6rem", fontWeight: 600, color: c.text, margin: 0, lineHeight: 1.2 }}>
                      {item.title}
                    </h3>
                    <div style={{ 
                      fontSize: "0.95rem", 
                      fontWeight: 500, 
                      color: c.muted, 
                      marginBottom: "0.75rem", 
                      display: "flex", 
                      alignItems: "center", 
                      justifyContent: (inv.programAlignment === 'left' ? 'flex-start' : inv.programAlignment === 'right' ? 'flex-end' : 'center'), 
                      gap: "0.4rem",
                      marginTop: "0.2rem"
                    }}>
                      <Clock size={14} style={{ opacity: 0.8 }} />
                      <span>{item.time}</span>
                    </div>
                    {(item.map || item.location) && (
                      <a 
                        href={item.map || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`}
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ 
                          display: "inline-flex", 
                          alignItems: "center", 
                          gap: "0.4rem", 
                          fontSize: "0.8rem",
                          color: c.primary,
                          textDecoration: "none",
                          fontWeight: 700,
                          padding: "0.35rem 0.9rem",
                          borderRadius: "999px",
                          background: `${c.primary}10`,
                          border: `1px solid ${c.primary}20`,
                          cursor: "pointer",
                          transition: "all 0.2s"
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = `${c.primary}20`;
                          e.currentTarget.style.borderColor = c.primary;
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = `${c.primary}10`;
                          e.currentTarget.style.borderColor = `${c.primary}20`;
                        }}
                      >
                        <span>Ver no Mapa</span>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                      </a>
                    )}
                  </div>
                ))}
              </div>
              {renderScrollButton('program', 'Ver Galeria')}
            </section>
          )}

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
                      style={{ aspectRatio: "1", borderRadius: "1.5rem", overflow: "hidden", border: `1px solid ${c.primary}10`, cursor: "zoom-in", transition: "transform 0.3s" }}
                      onMouseEnter={e => e.currentTarget.style.transform = "scale(1.02)"}
                      onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
                    >
                      <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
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
                      >
                        <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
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
                        marginBottom: "1.5rem", 
                        breakInside: "avoid", 
                        borderRadius: "1.5rem", 
                        overflow: "hidden", 
                        cursor: "zoom-in",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.05)"
                      }}
                    >
                      <img src={img} style={{ width: "100%", display: "block" }} alt="" />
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
                      style={{ transform: `rotate(${i % 2 === 0 ? -3 : 3}deg)` }}
                      onMouseEnter={e => {
                        e.currentTarget.style.transform = "scale(1.08) rotate(0deg)";
                        e.currentTarget.style.zIndex = "10";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.transform = `rotate(${i % 2 === 0 ? -3 : 3}deg)`;
                        e.currentTarget.style.zIndex = "1";
                      }}
                    >
                      <div style={{ width: "100%", height: "85%", overflow: "hidden", marginBottom: "0.5rem" }}>
                        <img src={img} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "#666", textAlign: "center", fontFamily: "var(--serif)" }}>Momentos Especiais</div>
                    </div>
                  ))}
                </div>
              )}
              {renderScrollButton('gallery', inv.showVideo ? 'Ver Vídeo' : 'Confirmar Presença')}
            </section>
          )}

          {inv.showVideo && (inv.videoUrl || inv.coupleVideoUrl) && (
            <section id="video" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: 800, padding: "4rem 1.5rem", boxSizing: "border-box" }}>
              <SectionTitle title="Vídeo do Casal" colors={c} fonts={f} />
              <div className="glass" style={{ padding: "1rem", borderRadius: "2rem", overflow: "hidden", background: c.card, border: `1px solid ${c.primary}15`, width: "100%" }}>
                <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", borderRadius: "1.25rem", overflow: "hidden", background: "black" }}>
                  {inv.coupleVideoUrl ? (
                    <video 
                      src={inv.coupleVideoUrl} 
                      controls 
                      playsInline
                      className="anim-scale"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                      poster={inv.splashImage}
                    />
                  ) : inv.videoUrl && (inv.videoUrl.includes("youtube.com") || inv.videoUrl.includes("youtu.be")) ? (
                    <iframe 
                      src={`https://www.youtube.com/embed/${inv.videoUrl.split('v=')[1]?.split('&')[0] || inv.videoUrl.split('/').pop()}`}
                      title="Wedding Video"
                      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : inv.videoUrl && inv.videoUrl.includes("vimeo.com") ? (
                    <iframe 
                      src={`https://player.vimeo.com/video/${inv.videoUrl.split('/').pop()}`}
                      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  ) : inv.videoUrl ? (
                    <video 
                      src={inv.videoUrl} 
                      controls 
                      playsInline
                      style={{ width: "100%", height: "100%", objectFit: "cover" }} 
                    />
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "white" }}>
                      O vídeo está a ser processado...
                    </div>
                  )}
                </div>
              </div>
              {renderScrollButton('video', 'Confirmar Presença')}
            </section>
          )}

          <div id="rsvp" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: "4rem 1.5rem", boxSizing: "border-box" }}>
            {inv.showCountdown && inv.eventDate && (
              <div style={{ marginBottom: "2.5rem", width: "100%", display: "flex", justifyContent: "center" }}>
                <Countdown date={inv.eventDate} colors={c} fonts={f} />
              </div>
            )}
            <div className="rsvp-card" style={{ background: c.card, border: `1px solid ${c.primary}15`, boxShadow: "0 40px 100px rgba(0,0,0,0.05)", width: "100%" }}>
               {inv.rsvpTitle && inv.rsvpTitle.trim() !== "" && (
                 <SectionTitle title={inv.rsvpTitle} colors={c} fonts={f} compact />
               )}
                {!inv.isPaid && !isTestGuest ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", padding: "2rem" }}>
                    <div style={{ fontSize: "1.25rem", fontWeight: 700, color: c.muted, fontFamily: `'${f.heading}', serif` }}>Confirmação Indisponível</div>
                    <p style={{ color: c.muted, lineHeight: 1.6, textAlign: "center", fontSize: "0.95rem" }}>
                      Este convite encontra-se com o pagamento pendente. Por favor, contacte os noivos.
                    </p>
                  </div>
                ) : isRsvpDeadlinePassed() && !rsvpDone ? (
                 <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", padding: "2rem" }}>
                   <Clock size={40} style={{ color: c.muted, opacity: 0.8, marginBottom: "0.5rem" }} />
                   <div style={{ fontSize: "1.25rem", fontWeight: 700, color: c.muted, fontFamily: `'${f.heading}', serif` }}>Confirmações Encerradas</div>
                   <p style={{ color: c.muted, lineHeight: 1.6, textAlign: "center", fontSize: "0.95rem" }}>
                     O prazo limite para confirmação de presença ({getRsvpDeadlineText()}) já passou. Agradecemos o vosso carinho e compreensão!
                   </p>
                 </div>
               ) : rsvpDone ? (
                 <div style={{ padding: "2rem" }}>
                   {rsvpStatus === 'CONFIRMED' ? (
                     <>
                       <div style={{ fontSize: "1.4rem", fontWeight: 700, color: c.primary, marginBottom: "0.5rem" }}>Presença Confirmada! 🎉</div>
                       <p style={{ color: c.text, opacity: 0.9, fontSize: "1.05rem", marginBottom: "1.5rem" }}>Obrigado pelo seu feedback. A vossa presença é o nosso melhor presente!</p>
                       
                       <div style={{ borderTop: `1px solid ${c.primary}20`, paddingTop: "1.5rem", marginTop: "1.5rem" }}>
                         <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: c.muted, marginBottom: "1.2rem" }}>Adicionar ao Calendário</p>
                         
                         <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: 280, margin: "0 auto" }}>
                           <a 
                             href={getGoogleUrl()} 
                             target="_blank" 
                             rel="noopener noreferrer"
                             style={{
                               display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem",
                               padding: "0.8rem 1.2rem", borderRadius: "999px", background: `${c.primary}10`,
                               border: `1px solid ${c.primary}25`, color: c.text, fontWeight: 600, fontSize: "0.9rem",
                               textDecoration: "none", transition: "all 0.2s"
                             }}
                             onMouseEnter={e => {
                               e.currentTarget.style.background = c.primary;
                               e.currentTarget.style.color = '#FFFFFF';
                             }}
                             onMouseLeave={e => {
                               e.currentTarget.style.background = `${c.primary}10`;
                               e.currentTarget.style.color = c.text;
                             }}
                           >
                             Google / Gmail
                           </a>
                           <a 
                             href={getIcsUrl()} 
                             download={`casamento-${inv.brideName}-${inv.groomName}.ics`}
                             style={{
                               display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem",
                               padding: "0.8rem 1.2rem", borderRadius: "999px", background: `${c.primary}10`,
                               border: `1px solid ${c.primary}25`, color: c.text, fontWeight: 600, fontSize: "0.9rem",
                               textDecoration: "none", transition: "all 0.2s"
                             }}
                             onMouseEnter={e => {
                               e.currentTarget.style.background = c.primary;
                               e.currentTarget.style.color = '#FFFFFF';
                             }}
                             onMouseLeave={e => {
                               e.currentTarget.style.background = `${c.primary}10`;
                               e.currentTarget.style.color = c.text;
                             }}
                           >
                             Apple Calendar / iCal
                           </a>
                           <a 
                             href={getOutlookUrl()} 
                             target="_blank" 
                             rel="noopener noreferrer"
                             style={{
                               display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem",
                               padding: "0.8rem 1.2rem", borderRadius: "999px", background: `${c.primary}10`,
                               border: `1px solid ${c.primary}25`, color: c.text, fontWeight: 600, fontSize: "0.9rem",
                               textDecoration: "none", transition: "all 0.2s"
                             }}
                             onMouseEnter={e => {
                               e.currentTarget.style.background = c.primary;
                               e.currentTarget.style.color = '#FFFFFF';
                             }}
                             onMouseLeave={e => {
                               e.currentTarget.style.background = `${c.primary}10`;
                               e.currentTarget.style.color = c.text;
                             }}
                           >
                             Outlook Web
                           </a>
                         </div>
                       </div>
                     </>
                   ) : (
                     <>
                       <div style={{ fontSize: "1.2rem", fontWeight: 700, color: c.muted, marginBottom: "0.5rem" }}>Obrigado pelo seu feedback!</div>
                       <p style={{ color: c.muted, marginTop: "1rem" }}>Lamentamos que não possa comparecer. Agradecemos por nos informar!</p>
                     </>
                   )}

                   {isRsvpDeadlinePassed() ? (
                     <p style={{ fontSize: "0.85rem", color: c.muted, fontStyle: "italic", marginTop: "2rem", textAlign: "center", opacity: 0.8 }}>
                       * O prazo limite para alterações ({getRsvpDeadlineText()}) já passou.
                     </p>
                   ) : (
                     <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
                       <button 
                         onClick={() => setRsvpDone(false)} 
                         style={{
                           padding: "0.7rem 1.5rem", borderRadius: "999px",
                           background: "transparent", border: `1px solid ${c.primary}40`,
                           color: c.text, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer",
                           transition: "all 0.2s"
                         }}
                         onMouseEnter={e => {
                           e.currentTarget.style.borderColor = c.primary;
                           e.currentTarget.style.color = c.primary;
                         }}
                         onMouseLeave={e => {
                           e.currentTarget.style.borderColor = `${c.primary}40`;
                           e.currentTarget.style.color = c.text;
                         }}
                       >
                         Alterar Confirmação
                       </button>
                     </div>
                   )}
                 </div>
               ) : (
                 <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                   <p style={{ color: c.muted, lineHeight: 1.6 }}>
                     Por favor, confirme a sua presença {getRsvpDeadlineText() ? `até o dia ${getRsvpDeadlineText()}` : "o mais breve possível"}.
                   </p>
                   <button onClick={() => handleRSVP('CONFIRMED')} style={{ padding: "1.2rem", borderRadius: "999px", background: c.primary, color: "white", border: "none", fontWeight: 700, cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>Confirmar Presença</button>
                   <button onClick={() => handleRSVP('DECLINED')} style={{ padding: "1.2rem", borderRadius: "999px", background: "transparent", color: c.text, border: `1px solid ${c.primary}40`, fontWeight: 700, cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>Não poderei ir</button>
                 </div>
               )}
            </div>
             {renderScrollButton('rsvp', inv.showGuestbook ? 'Deixar Mensagem' : inv.showSeating ? 'Mapa de Mesas' : 'Lista de Presentes')}
          </div>

          {inv.showGuestbook && (
            <div id="messages" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: "4rem 1.5rem", boxSizing: "border-box" }}>
                <Guestbook invitationId={id} colors={c} fonts={f} predefinedAuthor={guest?.name} title={inv.messagesTitle || "Felicitações"} isPaid={inv.isPaid || isTestGuest} guestId={guestId} />
              {renderScrollButton('messages', inv.showSeating ? 'Mapa de Mesas' : 'Lista de Presentes')}
            </div>
          )}

          {inv.showSeating && (
            <div id="seating" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: "4rem 1.5rem", boxSizing: "border-box" }}>
              <SeatingChart invitationId={id} colors={c} fonts={f} revealDate={inv.seatingRevealDate} guest={guest} title={inv.seatingTitle || "Mapa de Mesas"} />
              {renderScrollButton('seating', 'Lista de Presentes')}
            </div>
          )}

          {inv.showRegistry && (
            <div id="registry" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: "4rem 1.5rem", boxSizing: "border-box" }}>
               <Registry inv={inv} colors={c} fonts={f} title={inv.registryTitle || "Lista de Presentes"} predefinedGuestName={guest?.name} isOwner={isOwner} isPaid={inv.isPaid || isTestGuest} guestId={guestId} />
            </div>
          )}

            </>
          ) : (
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

        </div>

        <footer style={{ 
          marginTop: "8rem", 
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
      </main>
      </div>

      {/* Background Music Player */}
      {inv.musicUrl && inv.musicUrl !== "none" && <MusicPlayer url={inv.musicUrl} color={c.primary} forcePlay={isOpened} />}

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
  );
}
