"use client";
import React from "react";
import { Clock } from "lucide-react";
import SectionTitle from "./SectionTitle";
import Countdown from "./Countdown";
import { type Invitation } from "@/lib/invitations";
import { getGoogleCalendarUrl, getIcsUrl, getOutlookUrl } from "@/lib/date-utils";

interface RsvpSectionProps {
  inv: Invitation;
  c: any;
  f: any;
  isTestGuest: boolean;
  rsvpDone: boolean;
  rsvpStatus: "CONFIRMED" | "DECLINED" | null;
  setRsvpDone: (v: boolean) => void;
  handleRSVP: (status: "CONFIRMED" | "DECLINED") => Promise<void>;
  isRsvpDeadlinePassed: () => boolean;
  getRsvpDeadlineText: () => string;
  renderScrollButton: (id: string, label?: string) => React.ReactNode;
}

export default function RsvpSection({
  inv, c, f, isTestGuest, rsvpDone, rsvpStatus, setRsvpDone,
  handleRSVP, isRsvpDeadlinePassed, getRsvpDeadlineText, renderScrollButton,
}: RsvpSectionProps) {
  const calBtnStyle = {
    display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem",
    padding: "0.8rem 1.2rem", borderRadius: "999px", background: `${c.primary}10`,
    border: `1px solid ${c.primary}25`, color: c.text, fontWeight: 600, fontSize: "0.9rem",
    textDecoration: "none", transition: "all 0.2s",
  } as React.CSSProperties;

  return (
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
            {rsvpStatus === "CONFIRMED" ? (
              <>
                <div style={{ fontSize: "1.4rem", fontWeight: 700, color: c.primary, marginBottom: "0.5rem" }}>Presença Confirmada! 🎉</div>
                <p style={{ color: c.text, opacity: 0.9, fontSize: "1.05rem", marginBottom: "1.5rem" }}>
                  Obrigado pelo seu feedback. A vossa presença é o nosso melhor presente!
                </p>
                <div style={{ borderTop: `1px solid ${c.primary}20`, paddingTop: "1.5rem", marginTop: "1.5rem" }}>
                  <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: c.muted, marginBottom: "1.2rem" }}>
                    Adicionar ao Calendário
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: 280, margin: "0 auto" }}>
                    <a href={getGoogleCalendarUrl(inv)} target="_blank" rel="noopener noreferrer" style={calBtnStyle}
                      onMouseEnter={e => { e.currentTarget.style.background = c.primary; e.currentTarget.style.color = "#FFFFFF"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = `${c.primary}10`; e.currentTarget.style.color = c.text; }}>
                      Google / Gmail
                    </a>
                    <a href={getIcsUrl(inv)} download={`casamento-${inv.brideName}-${inv.groomName}.ics`} style={calBtnStyle}
                      onMouseEnter={e => { e.currentTarget.style.background = c.primary; e.currentTarget.style.color = "#FFFFFF"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = `${c.primary}10`; e.currentTarget.style.color = c.text; }}>
                      Apple Calendar / iCal
                    </a>
                    <a href={getOutlookUrl(inv)} target="_blank" rel="noopener noreferrer" style={calBtnStyle}
                      onMouseEnter={e => { e.currentTarget.style.background = c.primary; e.currentTarget.style.color = "#FFFFFF"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = `${c.primary}10`; e.currentTarget.style.color = c.text; }}>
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
                  style={{ padding: "0.7rem 1.5rem", borderRadius: "999px", background: "transparent", border: `1px solid ${c.primary}40`, color: c.text, fontWeight: 600, fontSize: "0.85rem", cursor: "pointer", transition: "all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = c.primary; e.currentTarget.style.color = c.primary; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = `${c.primary}40`; e.currentTarget.style.color = c.text; }}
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
            <button onClick={() => handleRSVP("CONFIRMED")} style={{ padding: "1.2rem", borderRadius: "999px", background: c.primary, color: "white", border: "none", fontWeight: 700, cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
              Confirmar Presença
            </button>
            <button onClick={() => handleRSVP("DECLINED")} style={{ padding: "1.2rem", borderRadius: "999px", background: "transparent", color: c.text, border: `1px solid ${c.primary}40`, fontWeight: 700, cursor: "pointer", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}>
              Não poderei ir
            </button>
          </div>
        )}
      </div>

      {renderScrollButton(
        "rsvp",
        inv.showGuestbook ? "Deixar Mensagem" : inv.showSeating ? "Mapa de Mesas" : "Lista de Presentes"
      )}
    </div>
  );
}
