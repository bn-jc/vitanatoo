import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, CalendarClock } from "lucide-react";
import type { Invitation, Guest } from "@/lib/invitations";
import { getGuestMessageBucket } from "@/lib/guests/messageTemplates";
import { countPeople } from "@/lib/guests/headcount";
import { getRsvpDeadline, daysUntil, formatRsvpDeadline, isRsvpDeadlineToday, DEFAULT_RSVP_DAYS_BEFORE_EVENT } from "@/lib/rsvp-deadline";
import { isBirthday } from "@/lib/invitation-types";
import { peopleComing } from "@/lib/guests/attending";

const RING_RADIUS = 36;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const RING_COLOR = "hsl(var(--p))";

function ProgressRing({ percent, label }: { percent: number; label: string }) {
  return (
    <div style={{ position: "relative", width: 88, height: 88, flexShrink: 0 }}>
      <svg viewBox="0 0 90 90" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
        <circle cx="45" cy="45" r={RING_RADIUS} fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
        <circle
          cx="45" cy="45" r={RING_RADIUS}
          fill="none"
          stroke={RING_COLOR}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE * (1 - percent / 100)}
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: "1rem", fontWeight: 800, color: RING_COLOR, lineHeight: 1 }}>{percent}%</span>
        <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "hsl(var(--fg2))", marginTop: "0.2rem" }}>{label}</span>
      </div>
    </div>
  );
}

function CardHeading({ title, badge }: { title: string; badge?: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.35rem", marginBottom: "0.4rem" }}>
      <span style={{ fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>
        {title}
      </span>
      {badge && <span className="badge" style={{ fontSize: "0.75rem", padding: "0.1rem 0.4rem", background: "hsl(var(--p) / 0.08)", color: RING_COLOR, fontWeight: 700 }}>
        {badge}
      </span>}
    </div>
  );
}

const cardFooterStyle: CSSProperties = {
  borderTop: "1px solid hsl(var(--border)/0.3)", paddingTop: "0.85rem", marginTop: "1rem",
  display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.5rem 1rem",
};

interface PlanningProgressProps {
  inv: Invitation;
  guests: Guest[];
  id: string;
}

export default function PlanningProgress({ inv, guests, id }: PlanningProgressProps) {
  const { total: totalGuests, confirmed, pending } = countPeople(guests);
  const engagementScore = totalGuests > 0 ? Math.round((confirmed / totalGuests) * 100) : 0;
  const deadline = getRsvpDeadline(inv);
  const daysLeft = deadline ? daysUntil(deadline.date) : null;
  const deadlineClosed = daysLeft === 0;
  const deadlineToday = deadline ? isRsvpDeadlineToday(deadline.date) : false;

  // The hero, above, already has the numbers: here only what they mean.
  const rsvpDesc = totalGuests === 0
    ? "Ainda sem convidados adicionados."
    : pending === 0
      ? "Já toda a gente respondeu."
      : confirmed === 0 ? "Ainda ninguém confirmou." : deadlineClosed ? "O prazo para responder já passou." : "Ainda há quem não tenha respondido.";

  // Invites: counted per guest entry (one invite each), using the Messages
  // tab's own buckets so the numbers match what the owner sees there.
  const inviteCount = guests.length;
  const notSent = guests.filter(g => getGuestMessageBucket(g) === "NOT_SENT").length;
  const failed = guests.filter(g => getGuestMessageBucket(g) === "FAILED").length;
  const reached = inviteCount - notSent - failed;
  const invitesPercentage = inviteCount > 0 ? Math.round((reached / inviteCount) * 100) : 0;
  const invitesDesc = inviteCount === 0
    ? "Ainda sem convidados adicionados."
    : notSent === 0 && failed === 0
      ? "Todos os convidados já receberam o convite."
      : notSent === 0
        ? "Todos os convites foram enviados, mas alguns envios falharam."
        : `${notSent} ${notSent === 1 ? "convidado ainda não recebeu" : "convidados ainda não receberam"} o convite.`;

  // Seating calculations
  const confirmedGuests = guests.filter(g => g.status === "CONFIRMED");
  const totalConfirmedSeats = confirmed;
  const seatedConfirmedSeats = confirmedGuests.filter(g => !!g.tableId).reduce((acc, g) => acc + peopleComing(g), 0);
  const seatingPercentage = totalConfirmedSeats > 0 ? Math.round((seatedConfirmedSeats / totalConfirmedSeats) * 100) : 0;
  const seatingDesc = totalConfirmedSeats === 0
    ? "Sem convidados confirmados para sentar ainda."
    : `${seatedConfirmedSeats} de ${totalConfirmedSeats} convidados confirmados já têm mesa.`;

  return (
    <div className="planning-progress glass">
      <div className="planning-progress-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <ClipboardList size={19} style={{ color: "hsl(var(--p))" }} />
          <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>
            Estado do planeamento
          </h2>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))", gap: "1.5rem", width: "100%" }}>
        {/* 1. RSVP Card */}
        <div className="progress-card">
          <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
            <ProgressRing percent={engagementScore} label="Vêm" />

            <div style={{ flex: 1 }}>
              <CardHeading title="Confirmações" />
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
                {rsvpDesc}
              </p>
            </div>
          </div>

          {(deadline || pending > 0) && (
            <div style={cardFooterStyle}>
              {deadline && (
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
                  <CalendarClock size={15} style={{ color: deadlineClosed ? "hsl(var(--error))" : "hsl(var(--p))", flexShrink: 0 }} />
                  <span>
                    {deadlineClosed ? (
                      <>Respostas fechadas a <strong style={{ color: "hsl(var(--fg))" }}>{formatRsvpDeadline(deadline.date)}</strong></>
                    ) : (
                      <>
                        Prazo: <strong style={{ color: "hsl(var(--fg))" }}>{formatRsvpDeadline(deadline.date)}</strong>
                        {" · "}{deadlineToday ? "hoje é o último dia" : daysLeft === 1 ? "falta 1 dia" : `faltam ${daysLeft} dias`}
                      </>
                    )}
                    {deadline.isDefault && (
                      <span title="Pode definir outro prazo em Editar › Secções › Confirmar Presença"> ({DEFAULT_RSVP_DAYS_BEFORE_EVENT} dias antes {isBirthday(inv) ? "da festa" : "do casamento"})</span>
                    )}
                  </span>
                </div>
              )}
              {pending > 0 && (
                <Link href={`/dashboard/${id}/guests?filter=PENDING`} className="dash-card-link">
                  Ver quem falta responder
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* 2. Invites Card */}
        <div className="progress-card">
          <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
            <ProgressRing percent={invitesPercentage} label="Enviados" />

            <div style={{ flex: 1 }}>
              <CardHeading title="Convites" badge={`${reached}/${inviteCount} enviados`} />
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
                {invitesDesc}
              </p>
              {failed > 0 && (
                <Link href={`/dashboard/${id}/guests?section=broadcast&lista=falharam`} className="dash-card-link" style={{ color: "hsl(var(--error))" }}>
                  {failed === 1 ? "1 envio falhou" : `${failed} envios falharam`}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {notSent > 0 && (
            <div style={{ ...cardFooterStyle, justifyContent: "flex-end" }}>
              <Link href={`/dashboard/${id}/guests?section=broadcast`} className="dash-card-link">
                Enviar convites
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* 3. Seating Card */}
        {inv.showSeating && (
          <div className="progress-card">
            <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start" }}>
              <ProgressRing percent={seatingPercentage} label="Mesas" />

              <div style={{ flex: 1 }}>
                <CardHeading title="Mesas" badge={`${seatedConfirmedSeats}/${totalConfirmedSeats} sentados`} />
                <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
                  {seatingDesc}
                </p>
              </div>
            </div>

            <div style={{ ...cardFooterStyle, justifyContent: "flex-end" }}>
              <Link href={`/dashboard/${id}/guests?section=tables`} className="dash-card-link">
                Organizar mesas
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
