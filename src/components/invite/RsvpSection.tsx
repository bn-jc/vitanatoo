"use client";
import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertCircle, Clock, MapPin, Scissors, Check, X, Loader2, Minus, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import SectionTitle from "./SectionTitle";
import { ThreadToCard } from "./thread/thread";
import { Burst, INK, onInk, spotColour } from "./panels/manga";
import { onBold } from "./bold";
import { PLUM, satin, onBox } from "./toybox/doll";
import RsvpProps from "./RsvpProps";
import { WHITE, grass, onGrass, onShirt, shirtColour } from "./pitch/football";
import { useInviteLayout } from "./InviteLayoutContext";
import Countdown from "./Countdown";
import { type Invitation, type InviteColors, type InviteFonts, type Guest } from "@/lib/invitations";
import { formatDateWithWeekday, getGoogleCalendarUrl, getIcsUrl, getOutlookUrl, getPartySizeText } from "@/lib/date-utils";
import { firstMoment, momentMapUrl } from "@/lib/first-moment";
import { isBirthday } from "@/lib/invitation-types";
import { parseCompanionNames, COMPANION_NAME_MAX_LENGTH } from "@/lib/companion-names";
import NameChipsInput from "@/components/ui/NameChipsInput";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";
import { scrollBehaviour } from "@/lib/scroll-behaviour";
import { eventName } from "@/lib/couple-names";
import { slugifyName } from "@/lib/slug";

const noSubscribe = () => () => {};

/** What a confirmation carries besides the answer, when the couple asks. */
export interface RsvpDetails {
  /** How many of the people invited are coming (Invitation.askAttendingCount). */
  attendingCount?: number;
  /** The names of the others coming (Invitation.askCompanionNames). */
  companionNames?: string[];
}

interface RsvpSectionProps {
  inv: Invitation;
  guest?: Guest | null;
  c: InviteColors;
  f: InviteFonts;
  rsvpDone: boolean;
  rsvpStatus: "CONFIRMED" | "DECLINED" | null;
  /** Why the last answer wasn't saved; said right above the button that was tapped. */
  rsvpError?: string | null;
  /** The server is sending the guest a WhatsApp reply to the RSVP just made
   * (only mentioned to the guest when they confirmed). */
  whatsappReplyComing?: boolean;
  setRsvpDone: (v: boolean) => void;
  /** `details`: sent with a confirmation when the couple asks for them. */
  handleRSVP: (status: "CONFIRMED" | "DECLINED", details?: RsvpDetails) => Promise<void>;
  isRsvpDeadlinePassed: () => boolean;
  getRsvpDeadlineText: () => string;
  renderScrollButton: (id: string) => React.ReactNode;
  /** The template's countdown tick effect (Template.styles.countdownTick). */
  countdownTick?: "sparkles";
}

/** What is stuck on the answer's card once the guest confirms. */
/** The title once the guest said yes, where the layout has words of its own: the question would still be asking. */
const ANSWERED: Record<string, string> = {
  thread: "Contamos consigo!",
  candles: "A sua fatia está guardada!",
  panels: "Já entrou na história!",
  pitch: "Já está na equipa!",
  toybox: "Já está na lista!",
  trail: "Lugar marcado na aventura!",
  cloth: "Contamos consigo!",
  vinyl: "Até à festa!",
};

const STAMPS: Record<string, string> = { trail: "A bordo!", cloth: "Estamos juntos!", vinyl: "Na pista!" };

export default function RsvpSection({
  inv, guest, c: page, f, rsvpDone, rsvpStatus, rsvpError = null, whatsappReplyComing = false, setRsvpDone,
  handleRSVP, isRsvpDeadlinePassed, getRsvpDeadlineText, renderScrollButton, countdownTick,
}: RsvpSectionProps) {
  // The calendar message's {{link}}: this page, known only in the browser.
  // Empty on the server and while hydrating, so both render the same links.
  const inviteLink = useSyncExternalStore(noSubscribe, () => window.location.href, () => "");
  const [loadingStatus, setLoadingStatus] = useState<"CONFIRMED" | "DECLINED" | null>(null);

  const partySizeText = getPartySizeText(guest);

  const invitedWithOthers = !!guest && guest.count > 1;
  // How many are coming, when the couple lets the guest say fewer: from 1 to
  // everyone invited, starting from their earlier answer (or everyone).
  const askAttending = !!inv.askAttendingCount && invitedWithOthers;
  const [chosenComing, setChosenComing] = useState<number | null>(null);
  const coming = guest ? (askAttending && chosenComing !== null ? chosenComing : peopleComing(guest)) : 1;

  // One name per other person coming, when the couple asks.
  const askCompanions = !!inv.askCompanionNames && invitedWithOthers;
  const companionSlots = askCompanions ? Math.max(coming - 1, 0) : 0;
  const savedCompanions = parseCompanionNames(guest?.companionNames);
  // What the guest typed; the names saved earlier until they do (the guest
  // can arrive after the first render, fetched by id).
  const [typedCompanions, setTypedCompanions] = useState<string[] | null>(null);
  const companions = typedCompanions ?? savedCompanions;
  // Names already on the invite (the couple's, or the guest's own from
  // before): the guest confirms them as they are, fixes or removes them.
  const prefilled = savedCompanions.length > 0;
  // Fewer coming than names given: the guest says which to take out.
  const extraNames = companionSlots > 0 ? Math.max(companions.length - companionSlots, 0) : 0;

  // The answer replaces a taller form, so what the guest sees next could end up
  // above the screen: once theirs is saved, the card comes back into view, with
  // the focus on it. Never on arriving with an answer already given.
  const cardRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const answeringRef = useRef(false);
  useEffect(() => {
    if (!rsvpDone || !answeringRef.current) return;
    answeringRef.current = false;
    cardRef.current?.focus({ preventScroll: true });
    cardRef.current?.scrollIntoView?.({ behavior: scrollBehaviour(), block: "start" });
  }, [rsvpDone]);
  useEffect(() => {
    if (rsvpError) errorRef.current?.scrollIntoView?.({ behavior: "auto", block: "center" });
  }, [rsvpError]);

  const birthday = isBirthday(inv);
  const moment = firstMoment(inv);

  const handleRsvpClick = async (status: "CONFIRMED" | "DECLINED") => {
    answeringRef.current = true;
    setLoadingStatus(status);
    try {
      const details: RsvpDetails = {};
      if (status === "CONFIRMED" && askAttending) details.attendingCount = coming;
      // Coming alone: no one to name, so any names given before go.
      if (status === "CONFIRMED" && askCompanions) details.companionNames = companionSlots > 0 ? companions : [];
      if (Object.keys(details).length) await handleRSVP(status, details);
      else await handleRSVP(status);
    } finally {
      setLoadingStatus(null);
    }
  };

  const isLoading = loadingStatus !== null;
  // The magazine layout's RSVP is a coupon to cut out (dashed in invite.css).
  const layout = useInviteLayout();
  const coupon = layout === "magazine";
  // In the toybox layout it is the tag tied to the box.
  // In the panels layout it is the big scene, in ink whatever the theme.
  // In the pitch layout the card is a piece of the pitch, chalk on grass in either theme.
  const c = layout === "pitch" ? onGrass(page) : layout === "panels" ? onInk(page) : layout === "toybox" ? onBox(page) : layout === "trail" || layout === "cloth" || layout === "vinyl" ? onBold(page, "#1B1712") : page;

  return (
    <div
      id="rsvp"
      style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", padding: coupon ? "clamp(4rem, 14vw, 7rem) var(--mag-gutter) 0" : "2.5rem 1.5rem", boxSizing: "border-box" }}
    >
      {inv.showCountdown && inv.eventDate && (
        <div style={{ marginBottom: "2.5rem", width: "100%", display: "flex", justifyContent: "center" }}>
          <Countdown date={inv.eventDate} colors={page} fonts={f} tick={countdownTick} />
        </div>
      )}

      {layout === "thread" && <ThreadToCard color={c.primary} />}

      <div
        ref={cardRef}
        id="rsvp-card"
        tabIndex={-1}
        className="rsvp-card"
        data-answer={rsvpDone ? rsvpStatus : undefined}
        style={{ background: c.card, border: `1px solid ${c.primary}15`, boxShadow: "0 40px 100px rgba(0,0,0,0.05)", width: "100%", overflow: "hidden", outline: "none", ...(layout === "pitch" ? grass(56) : {}) }}
      >
        <p role="status" className="sr-only">
          {rsvpDone ? (rsvpStatus === "DECLINED" ? "Resposta guardada: não vai poder ir." : "Presença confirmada.") : ""}
        </p>
        <RsvpProps c={page} confirmed={rsvpDone && rsvpStatus === "CONFIRMED"} />
        {coupon && (
          <span aria-hidden="true" style={{ position: "absolute", top: -12, left: "1.5rem", display: "flex", padding: "0 0.4rem", background: c.bg, color: c.primary }}>
            <Scissors size={22} />
          </span>
        )}
        {layout === "pitch" && rsvpDone && rsvpStatus === "CONFIRMED" && (
          <span aria-hidden="true" className="manga-yes" style={{ position: "absolute", top: "-1.5rem", right: "0.9rem", padding: "0.35rem 0.9rem 0.3rem", borderRadius: 6, background: shirtColour(c), color: onShirt(shirtColour(c)), border: `4px solid ${WHITE}`, fontFamily: `'${f.heading}', sans-serif`, fontSize: "1.9rem", fontWeight: 900, lineHeight: 1, textTransform: "uppercase" }}>Titular!</span>
        )}
        {STAMPS[layout ?? ""] && rsvpDone && rsvpStatus === "CONFIRMED" && (
          <span aria-hidden="true" className="manga-yes" style={{ position: "absolute", zIndex: 1, top: "-1.4rem", right: "0.4rem", padding: "0.5rem 1rem", background: page.accent, color: "#1B1712", border: `4px solid ${WHITE}`, borderRadius: layout === "cloth" ? 4 : "999px", fontFamily: `'${f.heading}', serif`, fontSize: "1.2rem", lineHeight: 1.1 }}>{STAMPS[layout ?? ""]}</span>
        )}
        {layout === "toybox" && rsvpDone && rsvpStatus === "CONFIRMED" && (
          <span aria-hidden="true" className="manga-yes" style={{ position: "absolute", top: "-1.1rem", right: "-0.3rem", width: "5.6rem", height: "5.6rem", borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: satin(page), color: PLUM, border: `4px solid ${WHITE}` }}>
            <span style={{ fontFamily: `'${f.heading}', serif`, fontSize: "1.9rem", lineHeight: 1 }}>VIP</span>
          </span>
        )}
        {layout === "panels" && rsvpDone && rsvpStatus === "CONFIRMED" && (
          <Burst fill={spotColour(c)} line={INK} size="6.5rem" className="manga-yes" style={{ position: "absolute", top: "-4.1rem", right: "-0.6rem", color: INK }}>
            <span aria-hidden="true" style={{ fontFamily: `'${f.heading}', sans-serif`, fontSize: "1.35rem", lineHeight: 1 }}>Boa!</span>
          </Burst>
        )}
        {inv.rsvpTitle && inv.rsvpTitle.trim() !== "" && (
          <SectionTitle title={rsvpDone && ANSWERED[layout ?? ""] ? (rsvpStatus === "CONFIRMED" ? ANSWERED[layout ?? ""] : "Vamos sentir a sua falta") : inv.rsvpTitle} colors={c} fonts={f} compact tied={rsvpDone && rsvpStatus === "CONFIRMED"} />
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
                O prazo limite para confirmação de presença ({getRsvpDeadlineText()}) já passou. Se ainda não respondeu, fale diretamente com {birthday ? "quem lhe enviou o convite" : "os noivos"}.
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
                    Obrigado por nos responder. A vossa presença é o nosso melhor presente!
                  </p>
                  {guest && isComingWithFewer(guest) && (
                    <p data-testid="rsvp-attending-done" style={{ color: c.text, fontSize: "0.95rem", lineHeight: 1.5, marginBottom: "0.5rem" }}>
                      Para {peopleComing(guest)} {peopleComing(guest) === 1 ? "pessoa" : "pessoas"} (de {guest.count}).
                    </p>
                  )}
                  {askCompanions && savedCompanions.length > 0 && (
                    <p data-testid="rsvp-companions-done" style={{ color: c.muted, fontSize: "0.9rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
                      Com {savedCompanions.join(", ")}
                    </p>
                  )}
                  {moment && (
                    <div data-testid="rsvp-first-moment" style={{ borderTop: `1px solid ${c.primary}20`, paddingTop: "1.5rem", marginTop: "1.5rem", color: c.text, lineHeight: 1.5 }}>
                      <p style={{ margin: 0, fontWeight: 700 }}>
                        {formatDateWithWeekday(inv.eventDate).replace(/^./, (l) => l.toLocaleUpperCase("pt-PT"))}
                      </p>
                      <p style={{ margin: "0.25rem 0 0", overflowWrap: "anywhere" }}>
                        {[moment.time, moment.title].filter(Boolean).join(" · ")}
                      </p>
                      {moment.location && <p style={{ margin: "0.25rem 0 0", overflowWrap: "anywhere" }}>{moment.location}</p>}
                      {momentMapUrl(moment) && (
                        <a href={momentMapUrl(moment)!} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem", minHeight: 44, color: c.primary, fontWeight: 700, textDecoration: "underline", textUnderlineOffset: "3px" }}>
                          <MapPin size={16} aria-hidden="true" /> Ver no mapa
                        </a>
                      )}
                    </div>
                  )}
                  <div style={{ borderTop: `1px solid ${c.primary}20`, paddingTop: "1.5rem", marginTop: "1.5rem" }}>
                    <p style={{ fontSize: "0.95rem", fontWeight: 600, color: c.text, marginBottom: "1rem" }}>
                      Guardar no calendário
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxWidth: 280, margin: "0 auto" }}>
                      {[
                        { href: getGoogleCalendarUrl(inv, guest, inviteLink), label: "Google" },
                        { href: getIcsUrl(inv, guest, inviteLink), label: "iPhone ou Mac", download: `${slugifyName(eventName(inv), "convite")}.ics` },
                        { href: getOutlookUrl(inv, guest, inviteLink), label: "Outlook" },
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
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, color: c.muted, marginBottom: "0.5rem" }}>Obrigado por nos responder</div>
                  <p style={{ color: c.muted, marginTop: "1rem" }}>Temos pena de que não possa vir.{isRsvpDeadlinePassed() ? "" : " Se os planos mudarem, diga-nos aqui."}</p>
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
                      minHeight: 44, padding: "0.7rem 1.5rem", borderRadius: "999px",
                      background: "transparent", border: `1px solid ${c.primary}40`,
                      color: c.text, fontWeight: 600, fontSize: "0.85rem",
                      cursor: "pointer", transition: "all 0.2s",
                    } as React.CSSProperties}
                  >
                    Alterar resposta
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
              {askAttending && guest && (
                <div data-testid="rsvp-attending" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.6rem" }}>
                  <p id="rsvp-attending-label" style={{ color: c.text, fontWeight: 600, fontSize: "0.9rem", lineHeight: 1.5, textAlign: "center", margin: 0 }}>
                    Quantos vêm?
                  </p>
                  <div role="group" aria-labelledby="rsvp-attending-label" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                    {([
                      { label: "Menos uma pessoa", icon: <Minus size={18} />, next: coming - 1, disabled: coming <= 1 },
                      null,
                      { label: "Mais uma pessoa", icon: <Plus size={18} />, next: coming + 1, disabled: coming >= guest.count },
                    ] as const).map((b, i) => b ? (
                      <button
                        key={b.label}
                        type="button"
                        aria-label={b.label}
                        disabled={b.disabled || isLoading}
                        onClick={() => setChosenComing(b.next)}
                        style={{
                          width: 44, height: 44, borderRadius: "50%", flexShrink: 0,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          background: "transparent", border: `1px solid ${c.primary}40`, color: c.primary,
                          opacity: b.disabled ? 0.35 : 1, cursor: b.disabled ? "default" : "pointer",
                          touchAction: "manipulation", WebkitTapHighlightColor: "transparent",
                        }}
                      >
                        {b.icon}
                      </button>
                    ) : (
                      <span key={i} data-testid="rsvp-attending-count" aria-live="polite" style={{ minWidth: "4.5rem", textAlign: "center", color: c.text, fontSize: "1.1rem", fontWeight: 700 }}>
                        {coming} <span style={{ fontWeight: 400, fontSize: "0.9rem", color: c.muted }}>de {guest.count}</span>
                      </span>
                    ))}
                  </div>
                  <p style={{ color: c.muted, fontSize: "0.8rem", lineHeight: 1.5, textAlign: "center", margin: 0 }}>
                    {coming === guest.count ? "Vêm todos. Se vierem menos, diga-nos aqui." : `Vêm ${coming} das ${guest.count} pessoas convidadas.`}
                  </p>
                </div>
              )}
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
                      // Each side on its own: the field adds room on the right
                      // for its + button, which a `padding` shorthand would clash with.
                      paddingTop: "0.85rem", paddingBottom: "0.85rem", paddingLeft: "1.1rem", paddingRight: "1.1rem",
                      borderRadius: "999px",
                      background: "transparent", border: `1px solid ${c.primary}40`,
                      color: c.text, fontSize: "1rem", textAlign: "center",
                    }}
                  />
                  {extraNames > 0 && (
                    <p role="alert" data-testid="rsvp-companions-extra" style={{ color: c.primary, fontWeight: 600, fontSize: "0.85rem", lineHeight: 1.5, textAlign: "center", margin: 0 }}>
                      {extraNames === 1
                        ? `Vêm ${coming} pessoas: retire 1 nome.`
                        : `Vêm ${coming} pessoas: retire ${extraNames} nomes.`}
                    </p>
                  )}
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
              {rsvpError && (
                <div ref={errorRef} role="alert" style={{ display: "flex", alignItems: "flex-start", gap: "0.6rem", padding: "0.85rem 1rem", borderRadius: "1rem", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.45)", color: c.text, fontSize: "0.95rem", fontWeight: 500, lineHeight: 1.5, textAlign: "left" }}>
                  <AlertCircle size={20} color="#EF4444" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{rsvpError}</span>
                </div>
              )}
              <button
                onClick={() => handleRsvpClick("CONFIRMED")}
                disabled={isLoading || extraNames > 0}
                style={{
                  padding: "1.2rem",
                  borderRadius: "999px",
                  background: isLoading && loadingStatus === "CONFIRMED" ? `${c.primary}cc` : c.primary,
                  color: c.onPrimary ?? "white",
                  border: "none",
                  fontWeight: 700,
                  cursor: isLoading || extraNames > 0 ? "not-allowed" : "pointer",
                  touchAction: "manipulation",
                  WebkitTapHighlightColor: "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                  transition: "all 0.2s",
                  opacity: (isLoading && loadingStatus !== "CONFIRMED") || extraNames > 0 ? 0.5 : 1,
                }}
              >
                {loadingStatus === "CONFIRMED" ? (
                  <><Loader2 size={18} className="spin" /> A confirmar...</>
                ) : "Confirmar Presença"}
              </button>
              <button
                className="rsvp-decline-btn"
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
              {inv.showChildrenNote !== false && (
              <p style={{ color: inv.easyReading ? c.text : c.muted, fontSize: inv.easyReading ? "0.875rem" : "0.8rem", fontStyle: "italic", lineHeight: 1.5, textAlign: "center", opacity: 0.85 }}>
                Este convite não é extensível a crianças fora do número de pessoas indicado. Crianças incluídas no convite devem vir sempre acompanhadas por um responsável.
              </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {renderScrollButton("rsvp")}
    </div>
  );
}
