import type { CSSProperties } from "react";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import type { Invitation, Guest } from "@/lib/invitations";

interface PlanningProgressProps {
  inv: Invitation;
  guests: Guest[];
  id: string;
}

export default function PlanningProgress({ inv, guests, id }: PlanningProgressProps) {
  const totalGuests = guests.reduce((a, g) => a + g.count, 0);
  const confirmed = guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0);
  const engagementScore = totalGuests > 0 ? Math.round((confirmed / totalGuests) * 100) : 0;
  const rsvpDesc = totalGuests === 0
    ? "Ainda sem convidados adicionados."
    : `${confirmed} de ${totalGuests} convidados confirmaram presença.`;

  // RSVP Circle Progress SVG math
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const rsvpDashOffset = circumference * (1 - engagementScore / 100);
  const ringColor = "hsl(var(--p))";

  // Seating calculations
  const confirmedGuests = guests.filter(g => g.status === "CONFIRMED");
  const totalConfirmedSeats = confirmedGuests.reduce((acc, g) => acc + g.count, 0);
  const seatedConfirmedSeats = confirmedGuests.filter(g => !!g.tableId).reduce((acc, g) => acc + g.count, 0);
  const seatingPercentage = totalConfirmedSeats > 0 ? Math.round((seatedConfirmedSeats / totalConfirmedSeats) * 100) : 0;
  const seatingDesc = totalConfirmedSeats === 0
    ? "Sem convidados confirmados para sentar ainda."
    : `${seatedConfirmedSeats} de ${totalConfirmedSeats} convidados confirmados já têm mesa.`;
  const seatingDashOffset = circumference * (1 - seatingPercentage / 100);

  // Registry calculations
  const registryItems = inv.registryItems || [];
  const totalItems = registryItems.length;
  const claimedCount = registryItems.filter(item => item.claimed).length;
  const claimRate = totalItems > 0 ? Math.round((claimedCount / totalItems) * 100) : 0;
  const registryDesc = totalItems === 0
    ? "Nenhum presente configurado nas Definições do convite."
    : `${claimedCount} de ${totalItems} presentes já foram escolhidos.`;

  return (
    <div className="planning-progress glass">
      <div className="planning-progress-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <ClipboardList size={19} style={{ color: "hsl(var(--p))" }} />
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>
            Estado do Planeamento
          </h3>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: "1.5rem", width: "100%" }}>
        {/* 1. RSVP Card */}
        <div className="progress-card">
          <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
            <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
              <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                <circle
                  cx="45" cy="45" r={radius}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={rsvpDashOffset}
                  style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                />
              </svg>
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: "1rem", fontWeight: 800, color: ringColor, lineHeight: 1 }}>{engagementScore}%</span>
                <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>RSVP</span>
              </div>
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.4rem" }}>
                <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                  Confirmações
                </span>
                <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${ringColor}15`, color: ringColor, fontWeight: 700 }}>
                  {confirmed}/{totalGuests}
                </span>
              </div>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
                {rsvpDesc}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Seating Card */}
        {inv.showSeating && (
          <div className="progress-card">
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
              <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
                <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                  <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="45" cy="45" r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={seatingDashOffset}
                    style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: "1rem", fontWeight: 800, color: ringColor, lineHeight: 1 }}>{seatingPercentage}%</span>
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>Mesas</span>
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                    Mesas
                  </span>
                  <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${ringColor}15`, color: ringColor, fontWeight: 700 }}>
                    {seatedConfirmedSeats}/{totalConfirmedSeats} sentados
                  </span>
                </div>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
                  {seatingDesc}
                </p>
              </div>
            </div>

            <div style={{ borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto", display: "flex", justifyContent: "flex-end" }}>
              <Link href={`/dashboard/${id}/guests?section=tables`} className="btn btn-ghost" style={{ padding: "0.45rem 1.1rem", fontSize: "0.8rem" }}>
                Organizar Mesas
              </Link>
            </div>
          </div>
        )}

        {/* 3. Registry Card */}
        {inv.showRegistry && (
          <div className="progress-card">
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
              <div style={{ position: "relative", width: 75, height: 75, flexShrink: 0 }}>
                <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                  <circle cx="45" cy="45" r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
                  <circle
                    cx="45" cy="45" r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - claimRate / 100)}
                    style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: "1rem", fontWeight: 800, color: ringColor, lineHeight: 1 }}>{claimRate}%</span>
                  <span style={{ fontSize: "0.55rem", fontWeight: 700, color: "hsl(var(--fg2))", textTransform: "uppercase", letterSpacing: "0.05em" }}>Presentes</span>
                </div>
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.4rem" }}>
                  <span style={{ fontSize: "0.68rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
                    Presentes
                  </span>
                  <span className="badge" style={{ fontSize: "0.65rem", padding: "0.1rem 0.4rem", background: `${ringColor}15`, color: ringColor, fontWeight: 700 }}>
                    {claimedCount}/{totalItems}
                  </span>
                </div>
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
                  {registryDesc}
                </p>
              </div>
            </div>

            <div style={{ borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "auto", display: "flex", justifyContent: "flex-end" }}>
              <Link href={`/dashboard/${id}/settings?tab=Presentes`} className="btn btn-ghost" style={{ padding: "0.45rem 1.1rem", fontSize: "0.8rem" }}>
                Ver Presentes
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
