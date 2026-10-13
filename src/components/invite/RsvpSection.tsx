"use client";
import React, { useState, useSyncExternalStore } from "react";
import { Clock, Check, X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SectionTitle from "./SectionTitle";
import Countdown from "./Countdown";
import { type Invitation, type InviteColors, type InviteFonts, type Guest } from "@/lib/invitations";
import { getGoogleCalendarUrl, getIcsUrl, getOutlookUrl, getPartySizeText } from "@/lib/date-utils";
import { parseCompanionNames, COMPANION_NAME_MAX_LENGTH } from "@/lib/companion-names";
import NameChipsInput from "@/components/ui/NameChipsInput";

const noSubscribe = () => () => {};

interface RsvpSectionProps {
  inv: Invitation;
  guest?: Guest | null;
  c: InviteColors;
  f: InviteFonts;
  rsvpDone: boolean;
  rsvpStatus: "CONFIRMED" | "DECLINED" | null;
  /** The server is sending the guest a WhatsApp reply to the RSVP just made
   * (only mentioned to the guest when they confirmed). */
  whatsappReplyComing?: boolean;
  setRsvpDone: (v: boolean) => void;
  /** `companionNames`: the names typed for the others in the party, sent
   * with a confirmation when the couple asks for them (Invitation.askCompanionNames). */
  handleRSVP: (status: "CONFIRMED" | "DECLINED", companionNames?: string[]) => Promise<void>;
  isRsvpDeadlinePassed: () => boolean;
  getRsvpDeadlineText: () => string;
  renderScrollButton: (id: string) => React.ReactNode;
}

export default function RsvpSection({
  inv, guest, c, f, rsvpDone, rsvpStatus, whatsappReplyComing = false, setRsvpDone,
  handleRSVP, isRsvpDeadlinePassed, getRsvpDeadlineText, renderScrollButton,
}: RsvpSectionProps) {
  // The calendar message's {{link}}: this page, known only in the browser.
  // Empty on the server and while hydrating, so both render the same links.
  const inviteLink = useSyncExternalStore(noSubscribe, () => window.location.href, () => "");
  const [loadingStatus, setLoadingStatus] = useState<"CONFIRMED" | "DECLINED" | null>(null);

  const partySizeText = getPartySizeText(guest);

  // One field per other person the invite is for, when the couple asks.
  const companionSlots = inv.askCompanionNames && guest && guest.count > 1 ? guest.count - 1 : 0;
  const savedCompanions = parseCompanionNames(guest?.companionNames);
  // What the guest typed; the names saved earlier until they do (the guest
  // can arrive after the first render, fetched by id).
  const [typedCompanions, setTypedCompanions] = useState<string[] | null>(null);
  const companions = (typedCompanions ?? savedCompanions).slice(0, companionSlots);
  // Names already on the invite (the couple's, or the guest's own from
  // before): the guest confirms them as they are, fixes or removes them.
  const prefilled = savedCompanions.length > 0;

  const handleRsvpClick = async (status: "CONFIRMED" | "DECLINED") => {
    setLoadingStatus(status);
    try {
      if (status === "CONFIRMED" && companionSlots > 0) await handleRSVP(status, companions);
      else await handleRSVP(status);
    } finally {
      setLoadingStatus(null);
    }
  };

  const isLoading = loadingStatus !== null;

  return (
    <div
      id="rsvp"
      style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: "2.5rem 1.5rem", boxSizing: "border-box" }}
    >
      {inv.showCountdown && inv.eventDate && (
        <div style={{ marginBottom: "2.5rem", width: "100%", display: "flex", justifyContent: "center" }}>
          <Countdown date={inv.eventDate} colors={c} fonts={f} />
        </div>
      )}

      <div
        className="rsvp-card"
        style={{ background: c.card, border: `1px solid ${c.primary}15`, boxShadow: "0 40px 100px rgba(0,0,0,0.05)", width: "100%", overflow: "hidden" }}
      >
        {inv.rsvpTitle && inv.rsvpTitle.trim() !== "" && (
          <SectionTitle title={inv.rsvpTitle} colors={c} fonts={f} compact />
        )}

        <AnimatePresence mode="wait">
          {isRsvpDeadlinePassed() && !rsvpDone ? (
            <motion.div
              key="deadline"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", padding: "2rem" }}
            >
              <Clock size={40} style={{ color: c.muted, opacity: 0.8, marginBottom: "0.5rem" }} />
              <div style={{ fontSize: "1.25rem", fontWeight: 700, color: c.muted, fontFamily: `'${f.heading}', serif` }}>Confirmações Encerradas</div>
              <p style={{ color: c.muted, lineHeight: 1.6, textAlign: "center", fontSize: "0.95rem" }}>
                O prazo limite para confirmação de presença ({getRsvpDeadlineText()}) já passou. Agradecemos o vosso carinho e compreensão!
              </p>
            </motion.div>
          ) : rsvpDone ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              style={{ padding: "2rem" }}
            >
              {rsvpStatus === "CONFIRMED" ? (
                <>
                  {/* Success icon */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring", stiffness: 220, damping: 15 }}
                    style={{
                      width: 56, height: 56, borderRadius: "50%",
                      background: `${c.primary}18`, border: `1.5px solid ${c.primary}40`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      margin: "0 auto 1.25rem",
                    }}
                  >
                    <Check size={26} color={c.primary} strokeWidth={2.5} />
                  </motion.div>
                  <div style={{ fontSize: "1.4rem", fontWeight: 700, color: c.primary, marginBottom: "0.5rem" }}>Presença Confirmada! 🎉</div>
                  <p style={{ color: c.text, opacity: 0.9, fontSize: "1.05rem", marginBottom: "1.5rem" }}>
                    Obrigado pelo seu feedback. A vossa presença é o nosso melhor presente!
                  </p>
                  {companionSlots > 0 && savedCompanions.length > 0 && (
                    <p data-testid="rsvp-companions-done" style={{ color: c.muted, fontSize: "0.9rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
                      Com {savedCompanions.join(", ")}
                    </p>
                  )}
                  <div style={{ borderTop: `1px solid ${c.primary}20`, paddingTop: "1.5rem", marginTop: "1.5rem" }}>
                    <p style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: c.muted, marginBottom: "1.2rem" }}>
                      Adicionar ao Calendário
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: 280, margin: "0 auto" }}>
                      {[
                        { href: getGoogleCalendarUrl(inv, guest, inviteLink), label: "Google / Gmail" },
                        { href: getIcsUrl(inv, guest, inviteLink), label: "Apple Calendar / iCal", download: `casamento-${inv.brideName}-${inv.groomName}.ics` },
                        { href: getOutlookUrl(inv, guest, inviteLink), label: "Outlook Web" },
                      ].map(({ href, label, download }) => (
                        <a
                          key={label}
                          href={href}
                          target={download ? undefined : "_blank"}
                          rel={download ? undefined : "noopener noreferrer"}
                          download={download}
                          className="rsvp-cal-btn"
                          style={{
                            "--cal-primary": c.primary,
                            "--cal-text": c.text,
                            display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem",
                            padding: "0.8rem 1.2rem", borderRadius: "999px",
                            background: `${c.primary}10`, border: `1px solid ${c.primary}25`,
                            color: c.text, fontWeight: 600, fontSize: "0.9rem",
                            textDecoration: "none", transition: "all 0.2s",
                          } as React.CSSProperties}
                        >
                          {label}
                        </a>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1, type: "spring", stiffness: 220, damping: 15 }}
                    style={{
                      width: 56, height: 56, borderRadius: "50%",
                      background: `${c.muted}18`, border: `1.5px solid ${c.muted}40`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      margin: "0 auto 1.25rem",
                    }}
                  >
                    <X size={26} color={c.muted} strokeWidth={2.5} />
                  </motion.div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, color: c.muted, marginBottom: "0.5rem" }}>Obrigado pelo seu feedback!</div>
                  <p style={{ color: c.muted, marginTop: "1rem" }}>Lamentamos que não possa comparecer. Agradecemos por nos informar!</p>
                </>
              )}
              {/* Only for a confirmation: its reply carries the card and the
                  day's details worth looking for; a decline's is a thank-you. */}
              {whatsappReplyComing && rsvpStatus === "CONFIRMED" && (
                <p
                  data-testid="rsvp-whatsapp-note"
                  style={{ marginTop: "1.5rem", fontSize: "0.85rem", lineHeight: 1.5, textAlign: "center", color: c.muted }}
                >
                  Vai receber uma confirmação no WhatsApp.
                </p>
              )}
              {isRsvpDeadlinePassed() ? (
                <p style={{ fontSize: "0.85rem", color: c.muted, fontStyle: "italic", marginTop: "2rem", textAlign: "center", opacity: 0.8 }}>
                  * O prazo limite para alterações ({getRsvpDeadlineText()}) já passou.
                </p>
              ) : (
                <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
                  <button
                    className="rsvp-change-btn"
                    onClick={() => setRsvpDone(false)}
                    style={{
                      "--btn-primary": c.primary,
                      "--btn-text": c.text,
                      padding: "0.7rem 1.5rem", borderRadius: "999px",
                      background: "transparent", border: `1px solid ${c.primary}40`,
                      color: c.text, fontWeight: 600, fontSize: "0.85rem",
                      cursor: "pointer", transition: "all 0.2s",
                    } as React.CSSProperties}
                  >
                    Alterar Confirmação
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="pending"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
            >
              <p style={{ color: c.muted, lineHeight: 1.6 }}>
                Por favor, confirme a sua presença {getRsvpDeadlineText() ? `até o dia ${getRsvpDeadlineText()}` : "o mais breve possível"}.
              </p>
              {partySizeText && (
                <p style={{ color: c.primary, fontWeight: 600, fontSize: "0.9rem", lineHeight: 1.6, textAlign: "center" }}>
                  {partySizeText}
                </p>
              )}
              <p style={{ color: c.muted, fontSize: "0.8rem", fontStyle: "italic", lineHeight: 1.5, textAlign: "center", opacity: 0.85 }}>
                Este convite não é extensível a crianças fora do número de pessoas indicado. Crianças incluídas no convite devem vir sempre acompanhadas por um responsável.
              </p>
              {companionSlots > 0 && (
                <div data-testid="rsvp-companions" style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  <p style={{ color: c.text, fontWeight: 600, fontSize: "0.9rem", lineHeight: 1.5, textAlign: "center", margin: 0 }}>
                    {prefilled ? "Quem vem consigo? Confirme os nomes." : companionSlots === 1 ? "Quem vem consigo?" : "Quem vem consigo? Indique os nomes."}
                  </p>
                  {prefilled && (
                    <p data-testid="rsvp-companions-hint" style={{ color: c.muted, fontSize: "0.8rem", lineHeight: 1.5, textAlign: "center", margin: 0 }}>
                      Se estiver tudo certo, basta confirmar. Toque num nome para o corrigir, ou no × para o retirar.
                    </p>
                  )}
                  <NameChipsInput
                    names={companions}
                    max={companionSlots}
                    onChange={setTypedCompanions}
                    label="Nome do acompanhante"
                    placeholder={companionSlots === 1 ? "Nome do acompanhante (opcional)" : "Escreva um nome (opcional)"}
                    maxLength={COMPANION_NAME_MAX_LENGTH}
                    disabled={isLoading}
                    centered
                    colors={{ accent: c.primary, text: c.text, muted: c.muted }}
                    inputStyle={{
                      padding: "0.85rem 1.1rem", borderRadius: "999px",
                      background: "transparent", border: `1px solid ${c.primary}40`,
                      color: c.text, fontSize: "1rem", textAlign: "center",
                    }}
                  />
                  {companions.length >= 2 && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => setTypedCompanions([])}
                      style={{
                        alignSelf: "center", padding: "0.3rem 0.6rem", background: "none", border: "none",
                        color: c.muted, fontSize: "0.8rem", textDecoration: "underline", cursor: "pointer",
                        touchAction: "manipulation",
                      }}
                    >
                      Retirar todos os nomes
                    </button>
                  )}
                </div>
              )}
              <button
                onClick={() => handleRsvpClick("CONFIRMED")}
                disabled={isLoading}
                style={{
                  padding: "1.2rem",
                  borderRadius: "999px",
                  background: isLoading && loadingStatus === "CONFIRMED" ? `${c.primary}cc` : c.primary,
                  color: "white",
                  border: "none",
                  fontWeight: 700,
                  cursor: isLoading ? "not-allowed" : "pointer",
                  touchAction: "manipulation",
                  WebkitTapHighlightColor: "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  transition: "all 0.2s",
                  opacity: isLoading && loadingStatus !== "CONFIRMED" ? 0.5 : 1,
                }}
              >
                {loadingStatus === "CONFIRMED" ? (
                  <><Loader2 size={18} className="spin" /> A confirmar...</>
                ) : "Confirmar Presença"}
              </button>
              <button
                onClick={() => handleRsvpClick("DECLINED")}
                disabled={isLoading}
                style={{
                  padding: "1.2rem",
                  borderRadius: "999px",
                  background: "transparent",
                  color: c.text,
                  border: `1px solid ${c.primary}40`,
                  fontWeight: 700,
                  cursor: isLoading ? "not-allowed" : "pointer",
                  touchAction: "manipulation",
                  WebkitTapHighlightColor: "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  transition: "all 0.2s",
                  opacity: isLoading && loadingStatus !== "DECLINED" ? 0.5 : 1,
                }}
              >
                {loadingStatus === "DECLINED" ? (
                  <><Loader2 size={18} className="spin" /> A guardar...</>
                ) : "Não poderei ir"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {renderScrollButton("rsvp")}
    </div>
  );
}
