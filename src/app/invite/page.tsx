"use client";
import { useEffect, useState } from "react";
import { Heart, Calendar, MapPin, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { getTemplate, type Template } from "@/lib/templates";

interface InvData {
  brideName: string; groomName: string;
  brideImage: string; groomImage: string;
  eventDate?: string; location?: string; message?: string; templateId?: string;
}

export default function InvitePage() {
  const [inv, setInv] = useState<InvData | null>(null);
  const [tmpl, setTmpl] = useState<Template | null>(null);
  const [rsvpDone, setRsvpDone] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem("invitation_data");
    if (raw) {
      const parsed: InvData = JSON.parse(raw);
      setInv(parsed);
      setTmpl(getTemplate(parsed.templateId || "onyx"));
    }
  }, []);

  if (!inv || !tmpl) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a0a0f" }}>
      <p style={{ color: "white", opacity: 0.5 }}>A carregar convite...</p>
    </div>
  );

  const c = tmpl.colors;
  const f = tmpl.fonts;
  const isLight = c.bg.startsWith('#f') || c.bg.startsWith('#ff') || c.bg === '#fdfaf5' || c.bg === '#fafaf9';
  const overlayText = isLight ? c.text : "#ffffff";

  return (
    <div style={{ minHeight: "100vh", background: c.bg, color: c.text, fontFamily: `'${f.body}', sans-serif` }}>
      {/* Back button */}
      <div style={{ position: "fixed", top: "1.5rem", left: "1.5rem", zIndex: 50 }}>
        <Link href="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem", borderRadius: "999px", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(10px)", border: `1px solid ${c.primary}40`, color: isLight ? c.text : "white", textDecoration: "none", fontSize: "0.875rem", fontWeight: 600 }}>
          <ArrowLeft size={15} /> Dashboard
        </Link>
      </div>

      {/* Glow orb */}
      <div style={{ position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)", width: 600, height: 600, background: `radial-gradient(circle, ${c.primary}20, transparent 70%)`, borderRadius: "50%", pointerEvents: "none", zIndex: 0 }} />

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "6rem 2rem 4rem" }}>
        {/* Eyebrow */}
        <p style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.35em", color: c.muted, marginBottom: "3rem" }}>
          Convidam vos ao
        </p>

        {/* Photos */}
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: "1.5rem", marginBottom: "3rem" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", transform: "rotate(-5deg) translateY(10px)" }}>
            <div style={{ width: 140, height: 180, borderRadius: "2rem", overflow: "hidden", border: `3px solid ${c.primary}60`, boxShadow: `0 20px 60px rgba(0,0,0,0.4)` }}>
              <img src={inv.brideImage} alt={inv.brideName} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <span style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.1rem", fontWeight: 600, color: c.text }}>{inv.brideName}</span>
          </div>

          <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "50%", background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 8px 32px ${c.primary}50`, flexShrink: 0, marginBottom: "2.5rem" }}>
            <Heart fill="white" color="white" size={20} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", transform: "rotate(5deg) translateY(10px)" }}>
            <div style={{ width: 140, height: 180, borderRadius: "2rem", overflow: "hidden", border: `3px solid ${c.secondary}60`, boxShadow: `0 20px 60px rgba(0,0,0,0.4)` }}>
              <img src={inv.groomImage} alt={inv.groomName} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            <span style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.1rem", fontWeight: 600, color: c.text }}>{inv.groomName}</span>
          </div>
        </div>

        {/* Title */}
        <h1 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "clamp(3rem, 8vw, 5.5rem)", fontWeight: 700, textAlign: "center", lineHeight: 1, marginBottom: "0.5rem", background: `linear-gradient(135deg, ${c.text}, ${c.primary})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Casamento
        </h1>
        <p style={{ fontSize: "0.95rem", fontWeight: 600, fontStyle: "italic", color: c.muted, marginBottom: "2rem", letterSpacing: "0.1em" }}>
          dos seus filhos
        </p>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2.5rem" }}>
          <div style={{ height: 1, width: 80, background: `${c.primary}60` }} />
          <Heart fill={c.primary} color={c.primary} size={14} />
          <div style={{ height: 1, width: 80, background: `${c.primary}60` }} />
        </div>

        {/* Event details */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem", marginBottom: "3rem", color: c.muted }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1rem" }}>
            <Calendar size={17} /><span>{inv.eventDate || "Data a definir"}</span>
          </div>
          {inv.location && (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "1rem" }}>
              <MapPin size={17} /><span>{inv.location}</span>
            </div>
          )}
        </div>

        {/* Message */}
        {inv.message && (
          <div style={{ maxWidth: 480, textAlign: "center", marginBottom: "3rem", color: c.muted, lineHeight: 1.8, fontStyle: "italic", fontSize: "1.05rem" }}>
            &ldquo;{inv.message}&rdquo;
          </div>
        )}

        {/* RSVP Card */}
        <div style={{ background: `${c.card}CC`, backdropFilter: "blur(20px)", border: `1px solid ${c.primary}30`, borderRadius: "2rem", padding: "2.5rem 3rem", textAlign: "center", maxWidth: 400, width: "100%", margin: "0 2rem" }}>
          {rsvpDone ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Heart fill="white" color="white" size={24} />
              </div>
              <h3 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.5rem", fontWeight: 700, color: c.text }}>Presença Confirmada!</h3>
              <p style={{ color: c.muted, fontSize: "0.95rem" }}>Obrigado! Estamos ansiosos por celebrar convosco.</p>
            </div>
          ) : (
            <>
              <p style={{ color: c.muted, fontSize: "0.82rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "0.75rem" }}>
                Confirme a sua presença
              </p>
              <h3 style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.4rem", fontWeight: 700, marginBottom: "1.75rem", color: c.text }}>
                Irá estar presente?
              </h3>
              <div style={{ display: "flex", gap: "1rem" }}>
                <button onClick={() => setRsvpDone(true)}
                  style={{ flex: 1, padding: "1rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: `'${f.body}', sans-serif`, fontWeight: 700, fontSize: "0.95rem", background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})`, color: "white", boxShadow: `0 8px 24px ${c.primary}40`, transition: "transform 0.2s" }}
                  onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
                  onMouseLeave={e => (e.currentTarget.style.transform = "none")}>
                  Sim, estarei lá! 🎉
                </button>
                <button
                  style={{ flex: 1, padding: "1rem", borderRadius: "999px", border: `1px solid ${c.primary}40`, cursor: "pointer", fontFamily: `'${f.body}', sans-serif`, fontWeight: 700, fontSize: "0.95rem", background: "transparent", color: c.text, transition: "border-color 0.2s" }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = c.primary)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = `${c.primary}40`)}>
                  Não poderei ir
                </button>
              </div>
            </>
          )}
        </div>

        {/* Template badge */}
        <div style={{ marginTop: "3rem", display: "flex", alignItems: "center", gap: "0.5rem", color: c.muted, fontSize: "0.78rem" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }} />
          <span>Template <strong>{tmpl.name}</strong> · Vitana.rsvp</span>
        </div>
      </div>
    </div>
  );
}
