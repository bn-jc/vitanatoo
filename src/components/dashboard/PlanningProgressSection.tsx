"use client";
import React from "react";
import Link from "next/link";
import { Sparkles, Check } from "lucide-react";
import { type Invitation, type Guest } from "@/lib/invitations";

interface PlanningProgressSectionProps {
  inv: Invitation;
  invitationId: string;
  guests: Guest[];
  totalGuests: number;
  confirmed: number;
}

export default function PlanningProgressSection({ inv, invitationId, guests, totalGuests, confirmed }: PlanningProgressSectionProps) {
  // 1. RSVP calculations
  const engagementScore = totalGuests > 0 ? Math.round((confirmed / totalGuests) * 100) : 0;

  const getEngagementLabel = (pct: number) => {
    if (totalGuests === 0) return { emoji: "💌", title: "Aguarda RSVPs", desc: "Partilhe o link do convite para começar a receber confirmações." };
    if (pct === 0) return { emoji: "📬", title: "Convites Enviados", desc: "Os convidados receberam o link. Aguardamos as primeiras respostas!" };
    if (pct < 25) return { emoji: "🌱", title: "A Crescer!", desc: `${confirmed} de ${totalGuests} confirmados.` };
    if (pct < 50) return { emoji: "🔥", title: "A Aumentar!", desc: `Já confirmaram ${pct}% dos convidados.` };
    if (pct < 75) return { emoji: "💪", title: "Mais de Metade!", desc: `${confirmed} confirmados de ${totalGuests}!` };
    if (pct < 100) return { emoji: "🎉", title: "Quase Completo!", desc: `Incrível! Faltam ${totalGuests - confirmed} respostas.` };
    return { emoji: "👑", title: "100% Confirmados!", desc: "Todos os convidados confirmaram presença!" };
  };
  const { emoji: rsvpEmoji, title: rsvpTitle, desc: rsvpDesc } = getEngagementLabel(engagementScore);
  const engagementColor = engagementScore === 100 ? "hsl(145 60% 45%)" : engagementScore >= 50 ? "hsl(280 80% 50%)" : "hsl(var(--p))";

  // RSVP Circle Progress SVG math
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const rsvpDashOffset = circumference * (1 - engagementScore / 100);

  // 2. Seating calculations (if shown)
  const confirmedGuests = guests.filter(g => g.status === "CONFIRMED");
  const totalConfirmedSeats = confirmedGuests.reduce((acc, g) => acc + g.count, 0);
  const seatedConfirmedSeats = confirmedGuests.filter(g => !!g.tableId).reduce((acc, g) => acc + g.count, 0);
  const seatingPercentage = totalConfirmedSeats > 0 ? Math.round((seatedConfirmedSeats / totalConfirmedSeats) * 100) : 0;
  const getSeatingLabel = (pct: number) => {
    if (totalConfirmedSeats === 0) return { emoji: "🍽️", title: "Sem Confirmados", desc: "Aguarde confirmações para sentar convidados." };
    if (pct === 0) return { emoji: "🪑", title: "Mesas Vazias", desc: "Nenhum convidado colocado numa mesa ainda." };
    if (pct < 100) return { emoji: "📋", title: "Em Curso!", desc: `Sentou ${seatedConfirmedSeats} de ${totalConfirmedSeats} convidados.` };
    return { emoji: "👑", title: "Concluído!", desc: "Todos os confirmados têm mesa atribuída!" };
  };
  const { emoji: seatingEmoji, title: seatingTitle, desc: seatingDesc } = getSeatingLabel(seatingPercentage);
  const seatingColor = seatingPercentage === 100 ? "hsl(145 60% 45%)" : seatingPercentage > 0 ? "hsl(280 80% 50%)" : "hsl(var(--p))";
  const seatingDashOffset = circumference * (1 - seatingPercentage / 100);

  // 3. Registry calculations (if shown)
  const registryItems = inv.registryItems || [];
  const totalItems = registryItems.length;
  const claimedCount = registryItems.filter(item => item.claimed).length;
  const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;
  const getRegistryLabel = (pct: number) => {
    if (totalItems === 0) return { emoji: "🎁", title: "Lista Vazia", desc: "Adicione presentes nas Definições do convite." };
    if (pct === 0) return { emoji: "📦", title: "Lista Pronta", desc: `A sua lista tem ${totalItems} presentes configurados.` };
    if (pct < 100) return { emoji: "🏡", title: "Em Progresso", desc: `Garantidos ${claimedCount} de ${totalItems} presentes.` };
    return { emoji: "👑", title: "Lista Completa!", desc: "Todos os presentes foram oferecidos!" };
  };
  const { emoji: registryEmoji, title: registryTitle, desc: registryDesc } = getRegistryLabel(claimRate);
  const registryColor = claimRate === 100 ? "hsl(145 60% 45%)" : claimRate > 0 ? "hsl(340 80% 50%)" : "hsl(var(--p))";

  return (
    <div style={{
      background: "linear-gradient(135deg, hsl(var(--card)/0.8), hsl(var(--bg2)/0.8))",
      backdropFilter: "blur(24px)",
      WebkitBackdropFilter: "blur(24px)",
      border: "1px solid hsl(var(--border))",
      borderRadius: "2rem",
      padding: "2rem",
      marginBottom: "2.5rem",
      position: "relative",
      boxShadow: "0 25px 50px -12px rgba(0,0,0,0.15)"
    }}>
      {/* Soft decorative ambient glow circles inside */}
      <div style={{ position: "absolute", width: 120, height: 120, borderRadius: "50%", background: "hsl(var(--p))", opacity: 0.05, top: -20, right: 40, filter: "blur(40px)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", width: 150, height: 150, borderRadius: "50%", background: "hsl(var(--s))", opacity: 0.05, bottom: -40, left: 20, filter: "blur(50px)", pointerEvents: "none" }} />

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem", borderBottom: "1px solid hsl(var(--border)/0.5)", paddingBottom: "1.25rem", marginBottom: "1.75rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <Sparkles size={20} style={{ color: "hsl(var(--p))", animation: "pulse 2s infinite" }} />
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", fontWeight: 700, margin: 0 }}>
            Progresso do Planeamento
          </h3>
        </div>
        <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>
          Acompanhe os preparativos do vosso dia
        </div>
      </div>

      {/* Grid — single card is max-width capped */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: "1.5rem", width: "100%" }}>
        {/* 1. RSVP Card */}
        <div
          className="progress-card"
          style={{
            "--theme-hover-border": `${engagementColor}40`,
            "--theme-hover-shadow": `${engagementColor}25`
          } as React.CSSProperties}
        >
          <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
            {/* Ring */}
            <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
              <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                <circle
                  cx="45" cy="45" r={radius}
                  fill="none"
                  stroke={engagementColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={rsvpDashOffset}
                  style={{
                    transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
                    "--pulse-color": `${engagementColor}40`
                  } as React.CSSProperties}
                  className="glow-active"
                />
              </svg>
              <div style={{
                position: "absolute", inset: 0,
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
              }}>
                <span style={{ fontSize: "1rem", fontWeight: 800, color: engagementColor, lineHeight: 1 }}>{engagementScore}%</span>
                <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>RSVP</span>
              </div>
            </div>

            {/* Text */}
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.3rem" }}>
                <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                  RSVP
                </span>
                <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${engagementColor}15`, color: engagementColor, fontWeight: 700 }}>
                  {confirmed}/{totalGuests}
                </span>
              </div>
              <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.25rem 0" }}>
                {rsvpEmoji} {rsvpTitle}
              </h4>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", lineHeight: 1.45, margin: 0 }}>
                {rsvpDesc}
              </p>
            </div>
          </div>

          {/* Milestones bar */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto" }}>
            {[
              { label: "25%", reached: engagementScore >= 25, color: "hsl(35 80% 50%)", bg: "hsl(35 80% 50%/0.08)", border: "hsl(35 80% 50%/0.2)" },
              { label: "50%", reached: engagementScore >= 50, color: "hsl(280 80% 50%)", bg: "hsl(280 80% 50%/0.08)", border: "hsl(280 80% 50%/0.2)" },
              { label: "75%", reached: engagementScore >= 75, color: "hsl(340 80% 50%)", bg: "hsl(340 80% 50%/0.08)", border: "hsl(340 80% 50%/0.2)" },
              { label: "100%", reached: engagementScore >= 100, color: "hsl(145 60% 45%)", bg: "hsl(145 60% 45%/0.08)", border: "hsl(145 60% 45%/0.2)" },
            ].map(m => (
              <div
                key={m.label}
                className={`milestone-item ${m.reached ? 'reached' : ''}`}
                style={{
                  "--ms-bg": m.bg,
                  "--ms-border": m.border,
                  "--ms-text": m.color,
                  "--ms-shadow": `${m.color}15`
                } as React.CSSProperties}
              >
                <div style={{
                  width: 10, height: 10, borderRadius: "50%",
                  background: m.reached ? m.color : "hsl(var(--border))",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  {m.reached && <Check size={6} color="white" strokeWidth={5} />}
                </div>
                <span style={{ fontWeight: 700 }}>
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Seating Card */}
        {inv.showSeating && (
          <div
            className="progress-card"
            style={{
              "--theme-hover-border": `${seatingColor}40`,
              "--theme-hover-shadow": `${seatingColor}25`
            } as React.CSSProperties}
          >
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
              {/* Ring */}
              <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
                <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                  <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="45" cy="45" r={radius}
                    fill="none"
                    stroke={seatingColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={seatingDashOffset}
                    style={{
                      transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
                      "--pulse-color": `${seatingColor}40`
                    } as React.CSSProperties}
                    className="glow-active"
                  />
                </svg>
                <div style={{
                  position: "absolute", inset: 0,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center"
                }}>
                  <span style={{ fontSize: "1rem", fontWeight: 800, color: seatingColor, lineHeight: 1 }}>{seatingPercentage}%</span>
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>Mesas</span>
                </div>
              </div>

              {/* Text */}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.3rem" }}>
                  <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                    Mesas
                  </span>
                  <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${seatingColor}15`, color: seatingColor, fontWeight: 700 }}>
                    {seatedConfirmedSeats}/{totalConfirmedSeats} sentados
                  </span>
                </div>
                <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.25rem 0" }}>
                  {seatingEmoji} {seatingTitle}
                </h4>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", lineHeight: 1.45, margin: 0 }}>
                  {seatingDesc}
                </p>
              </div>
            </div>

            {/* Action button */}
            <div style={{ borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto", display: "flex", justifyContent: "flex-end" }}>
              <Link
                href={`/dashboard/${invitationId}/guests?tab=tables`}
                className="btn hover-scale"
                style={{
                  padding: "0.45rem 1.1rem",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "white",
                  background: `linear-gradient(135deg, ${seatingColor}, hsl(var(--p2)))`,
                  border: "none",
                  borderRadius: "999px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  textDecoration: "none",
                  boxShadow: `0 4px 14px ${seatingColor}30`
                }}
              >
                Organizar Mesas →
              </Link>
            </div>
          </div>
        )}

        {/* 3. Registry Card */}
        {inv.showRegistry && (
          <div
            className="progress-card"
            style={{
              "--theme-hover-border": `${registryColor}40`,
              "--theme-hover-shadow": `${registryColor}25`
            } as React.CSSProperties}
          >
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
              {/* Thermometer SVG */}
              <div style={{ position: "relative", width: 45, height: 75, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 60 90" style={{ width: "100%", height: "100%" }}>
                  <rect x="25" y="10" width="10" height="55" rx="5" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
                  <circle cx="30" cy="70" r="12" fill="none" stroke="hsl(var(--border))" strokeWidth="4" />
                  <rect x="27" y="12" width="6" height="51" rx="3" fill="hsl(var(--border)/0.2)" />
                  <circle cx="30" cy="70" r="10" fill="hsl(var(--border)/0.2)" />
                  {(() => {
                    const fillHeight = (claimRate / 100) * 51;
                    const fillY = 63 - fillHeight;
                    return (
                      <>
                        <circle cx="30" cy="70" r="10" fill={registryColor} />
                        {claimRate > 0 && (
                          <rect
                            x="27"
                            y={fillY}
                            width="6"
                            height={fillHeight}
                            rx="3"
                            fill={registryColor}
                            className="thermometer-level"
                          />
                        )}
                      </>
                    );
                  })()}
                  <g transform="translate(30, 70)">
                    <path
                      d="M-3,-1 C-5,-3 -5,-6 -3,-8 C-1,-9 0,-6 0,-6 C0,-6 1,-9 3,-8 C5,-6 5,-3 3,-1 L0,2 Z"
                      fill="white"
                      style={{ transform: "scale(0.8)" }}
                    />
                  </g>
                </svg>
                <div style={{ position: "absolute", bottom: -8, fontSize: "0.68rem", fontWeight: 800, color: registryColor }}>
                  {claimRate}%
                </div>
              </div>

              {/* Text */}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.3rem" }}>
                  <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                    Presentes
                  </span>
                  <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${registryColor}15`, color: registryColor, fontWeight: 700 }}>
                    {claimedCount}/{totalItems} garantidos
                  </span>
                </div>
                <h4 style={{ fontFamily: "var(--serif)", fontSize: "1.05rem", fontWeight: 700, margin: "0 0 0.25rem 0" }}>
                  {registryEmoji} {registryTitle}
                </h4>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.8rem", lineHeight: 1.45, margin: 0 }}>
                  {registryDesc}
                </p>
              </div>
            </div>

            {/* Action button */}
            <div style={{ borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto", display: "flex", justifyContent: "flex-end" }}>
              <Link
                href={`/dashboard/${invitationId}/settings?tab=Presentes`}
                className="btn hover-scale"
                style={{
                  padding: "0.45rem 1.1rem",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: "white",
                  background: `linear-gradient(135deg, ${registryColor}, hsl(var(--p2)))`,
                  border: "none",
                  borderRadius: "999px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  textDecoration: "none",
                  boxShadow: `0 4px 14px ${registryColor}30`
                }}
              >
                Ver Presentes →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
