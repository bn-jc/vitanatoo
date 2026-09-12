"use client";
import type { Dispatch, SetStateAction, TouchEvent } from "react";
import { Phone, Eye, X, Check, ChevronRight, Send, Loader2 } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import type { BroadcastFilter } from "@/lib/exportMassSendingCsv";
import { generateSlugPath } from "@/lib/slug";
import { getStatusConfig } from "@/components/dashboard/guests/GuestStatusBadge";
import { getInitials, getNameHue } from "@/lib/guestAvatar";
import BroadcastPhonePreview from "@/components/dashboard/guests/broadcast/BroadcastPhonePreview";

interface ActiveQueueCardProps {
  currentGuest: Guest | null;
  activeQueue: Guest[];
  queueIndex: number;
  setQueueIndex: Dispatch<SetStateAction<number>>;
  invitationId: string;
  broadcastFilter: BroadcastFilter;
  waTemplate: string;
  nudgeTemplate: string;
  infoTemplate: string;
  sharedGuestIds: string[];
  handleTouchStart: (e: TouchEvent) => void;
  handleTouchEnd: (e: TouchEvent) => void;
  sentOverlayGuestId: string | null;
  swipeHintShown: boolean;
  dismissSwipeHint: () => void;
  confettiGuestId: string | null;
  sendingSMS: boolean;
  sendingWhatsApp: boolean;
  handleBroadcastWhatsAppShare: (g: Guest) => void | Promise<void>;
  handleBroadcastSMSSend: (g: Guest) => void | Promise<void>;
  unmarkAsShared: (guestId: string) => void;
  markAsShared: (guestId: string) => void;
  onSuccess: (message: string) => void;
  startAutoAdvance: () => void;
  cancelAutoAdvance: () => void;
  autoAdvanceCountdown: number | null;
}

export default function ActiveQueueCard({
  currentGuest,
  activeQueue,
  queueIndex,
  setQueueIndex,
  invitationId,
  broadcastFilter,
  waTemplate,
  nudgeTemplate,
  infoTemplate,
  sharedGuestIds,
  handleTouchStart,
  handleTouchEnd,
  sentOverlayGuestId,
  swipeHintShown,
  dismissSwipeHint,
  confettiGuestId,
  sendingSMS,
  sendingWhatsApp,
  handleBroadcastWhatsAppShare,
  handleBroadcastSMSSend,
  unmarkAsShared,
  markAsShared,
  onSuccess,
  startAutoAdvance,
  cancelAutoAdvance,
  autoAdvanceCountdown,
}: ActiveQueueCardProps) {
  const current = currentGuest;
  if (!current) return null;

  const path = generateSlugPath(invitationId, current.id);
  const url = `${window.location.origin}${path}`;
  let finalMsg = waTemplate;
  if (broadcastFilter === "NUDGE") {
    finalMsg = nudgeTemplate;
  } else if (broadcastFilter === "CONFIRMED") {
    finalMsg = infoTemplate;
  } else if (broadcastFilter === "ALL") {
    const isSent = sharedGuestIds.includes(current.id);
    if (current.status === "CONFIRMED") {
      finalMsg = infoTemplate;
    } else if (isSent) {
      finalMsg = nudgeTemplate;
    } else {
      finalMsg = waTemplate;
    }
  }
  finalMsg = finalMsg.replace(/\{\{nome\}\}/g, current.name).replace(/\{\{link\}\}/g, url);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr",
        gap: "1.5rem",
      }}
    >
      <div
        className="glass queue-card"
        style={{
          padding: "2rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
          position: "relative",
          overflow: "hidden",
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Sent overlay */}
        {sentOverlayGuestId === current.id && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 10,
              background: "rgba(37,211,102,0.92)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.75rem",
              borderRadius: "inherit",
              animation: "sentOverlayIn 0.25s ease both",
              backdropFilter: "blur(4px)",
            }}
          >
            <div style={{ fontSize: "3rem" }}>✅</div>
            <span
              style={{
                color: "white",
                fontWeight: 800,
                fontSize: "1.2rem",
                letterSpacing: "0.01em",
              }}
            >
              Enviado!
            </span>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.85rem" }}>
              WhatsApp aberto para {current.name}
            </span>
          </div>
        )}

        {/* Mobile swipe hint overlay */}
        {!swipeHintShown && activeQueue.length > 1 && (
          <div
            className="show-mobile-flex"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 9,
              background: "rgba(0,0,0,0.68)",
              backdropFilter: "blur(4px)",
              WebkitBackdropFilter: "blur(4px)",
              display: "none",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              gap: "0.75rem",
              borderRadius: "inherit",
              padding: "1rem",
              textAlign: "center",
            }}
            onClick={dismissSwipeHint}
          >
            <div className="swipe-hand-icon" style={{ fontSize: "3rem" }}>
              👆
            </div>
            <span style={{ fontWeight: 800, fontSize: "1.1rem" }}>Deslize para navegar</span>
            <span
              style={{
                color: "rgba(255,255,255,0.8)",
                fontSize: "0.82rem",
                maxWidth: "240px",
                lineHeight: 1.4,
              }}
            >
              Arraste para o lado para avançar ou recuar na fila de convidados.
            </span>
            <button
              type="button"
              className="btn"
              style={{
                background: "white",
                color: "black",
                padding: "0.45rem 1.25rem",
                borderRadius: "999px",
                fontSize: "0.75rem",
                fontWeight: 700,
                border: "none",
                marginTop: "0.5rem",
              }}
            >
              Entendi!
            </button>
          </div>
        )}

        {/* Header: label + dot-step progress */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
          }}
        >
          <span
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: "hsl(var(--p))",
            }}
          >
            {broadcastFilter === "NOT_SENT"
              ? "📩 Novos Envios"
              : broadcastFilter === "NUDGE"
              ? "⏰ Lembretes"
              : broadcastFilter === "CONFIRMED"
              ? "🎉 Confirmados"
              : "📋 Todos"}
          </span>
          {/* Dot-step indicator */}
          <div style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
            {Array.from({ length: Math.min(activeQueue.length, 10) }).map((_, dotIdx) => {
              const step =
                activeQueue.length <= 10
                  ? dotIdx
                  : Math.floor((dotIdx * activeQueue.length) / 10);
              const isPast =
                activeQueue.length <= 10 ? dotIdx < queueIndex : step < queueIndex;
              const isCurrent =
                activeQueue.length <= 10
                  ? dotIdx === queueIndex
                  : dotIdx === 9
                  ? queueIndex >= step
                  : step === queueIndex;
              return (
                <div
                  key={dotIdx}
                  style={{
                    width: isCurrent ? 20 : 6,
                    height: 6,
                    borderRadius: 999,
                    background: isCurrent
                      ? "hsl(var(--p))"
                      : isPast
                      ? "hsl(var(--p)/0.4)"
                      : "hsl(var(--border))",
                    transition: "all 0.3s ease",
                  }}
                />
              );
            })}
            <span
              style={{
                fontSize: "0.68rem",
                color: "hsl(var(--fg2))",
                fontWeight: 600,
                marginLeft: "0.25rem",
              }}
            >
              {queueIndex + 1}/{activeQueue.length}
            </span>
          </div>
        </div>

        {/* Thin progress bar */}
        <div
          style={{
            height: 4,
            width: "100%",
            background: "hsl(var(--card2))",
            borderRadius: 999,
            overflow: "hidden",
            marginTop: "-0.75rem",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${((queueIndex + 1) / activeQueue.length) * 100}%`,
              background: "linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))",
              transition: "width 0.35s ease",
            }}
          />
        </div>

        {/* Guest Details with Avatar */}
        <div
          style={{
            background: "hsl(var(--card2))",
            padding: "1.25rem",
            borderRadius: "1rem",
            border: "1px solid hsl(var(--border))",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "0.5rem",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                flexWrap: "wrap",
              }}
            >
              {/* Guest avatar */}
              {(() => {
                const initials = getInitials(current.name);
                const hue = getNameHue(current.name);
                return (
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 70% 60%))`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "white",
                      fontWeight: 800,
                      fontSize: "1rem",
                      flexShrink: 0,
                      boxShadow: `0 4px 14px hsl(${hue} 65% 55% / 0.35)`,
                    }}
                  >
                    {initials}
                  </div>
                );
              })()}
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }}>
                {current.name}
              </h3>
              {/* RSVP Status Pill */}
              {(() => {
                const sc = getStatusConfig(current.status);
                return (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.3rem",
                      padding: "0.2rem 0.6rem",
                      borderRadius: "999px",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      background: sc.bg,
                      color: sc.color,
                      border: sc.border,
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: "50%",
                        background: sc.color,
                      }}
                    />
                    {sc.label}
                  </span>
                );
              })()}
            </div>
            {/* Sent/Not Sent Badge */}
            {(() => {
              const isSent = sharedGuestIds.includes(current.id);
              return (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    padding: "0.25rem 0.65rem",
                    borderRadius: "999px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: isSent
                      ? "hsl(145 60% 50% / 0.12)"
                      : "hsl(var(--fg2)/0.06)",
                    color: isSent ? "hsl(145 60% 45%)" : "hsl(var(--fg2))",
                    border: isSent
                      ? "1px solid hsl(145 60% 50% / 0.2)"
                      : "1px solid hsl(var(--border))",
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: isSent ? "hsl(145 60% 50%)" : "hsl(var(--fg2)/0.6)",
                    }}
                  />
                  {isSent ? "Enviado" : "Não Enviado"}
                </span>
              );
            })()}
          </div>
          {/* Template in Use Chip */}
          {(() => {
            const isSent = sharedGuestIds.includes(current.id);
            let templateLabel = "📩 Convite Inicial";
            let templateColor = "hsl(var(--p))";
            let templateBg = "hsl(var(--p)/0.08)";
            if (
              broadcastFilter === "NUDGE" ||
              (broadcastFilter === "ALL" && isSent && current.status !== "CONFIRMED")
            ) {
              templateLabel = "⏰ Lembrete de Presença";
              templateColor = "hsl(45 90% 38%)";
              templateBg = "hsl(45 90% 55%/0.1)";
            } else if (
              broadcastFilter === "CONFIRMED" ||
              (broadcastFilter === "ALL" && current.status === "CONFIRMED")
            ) {
              templateLabel = "🎉 Mensagem de Confirmados";
              templateColor = "hsl(145 60% 38%)";
              templateBg = "hsl(145 60% 50%/0.1)";
            }
            return (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.35rem",
                  padding: "0.25rem 0.75rem",
                  background: templateBg,
                  border: `1px solid ${templateColor}40`,
                  borderRadius: "0.5rem",
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  color: templateColor,
                  marginBottom: "0.5rem",
                }}
              >
                <span style={{ fontWeight: 700, opacity: 0.75 }}>Modelo:</span>{" "}
                {templateLabel}
              </div>
            );
          })()}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              fontSize: "0.85rem",
              color: "hsl(var(--fg2))",
              alignItems: "center",
            }}
          >
            {current.phone ? (
              <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <Phone size={13} /> {current.phone}
              </span>
            ) : (
              <span style={{ color: "hsl(0 80% 60%)" }}>⚠️ Sem telemóvel configurado</span>
            )}
            <span>
              👥 {current.count} {current.count === 1 ? "pessoa" : "pessoas"}
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
                color: "hsl(var(--p))",
                fontWeight: 600,
              }}
              title={`${current.openedCount ?? 0} visualizações`}
            >
              <Eye size={13} /> {current.openedCount ?? 0}{" "}
              {current.openedCount === 1 ? "visualização" : "visualizações"}
            </span>
            {/* Preview Link Badge */}
            <a
              href={path}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
                color: "hsl(var(--p))",
                fontWeight: 700,
                textDecoration: "none",
                border: "1px solid hsl(var(--p)/0.2)",
                background: "hsl(var(--p)/0.05)",
                padding: "0.15rem 0.5rem",
                borderRadius: "0.5rem",
                fontSize: "0.78rem",
              }}
            >
              👁️ Ver como Convidado
            </a>
          </div>
        </div>

        {/* WhatsApp phone mockup */}
        <BroadcastPhonePreview guestName={current.name} message={finalMsg} />

        {/* Action buttons */}
        <div
          className="queue-actions-row"
          style={{
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
            borderTop: "1px solid hsl(var(--border))",
            paddingTop: "1.5rem",
            marginTop: "0.5rem",
          }}
        >
          {/* WhatsApp button with confetti burst */}
          <div
            style={{
              position: "relative",
              flex: 1,
              minWidth: "200px",
              display: "flex",
              alignItems: "stretch",
            }}
          >
            <button
              type="button"
              disabled={sendingWhatsApp}
              onClick={() => handleBroadcastWhatsAppShare(current)}
              className="btn queue-action-btn"
              style={{
                background: "#25D366",
                color: "white",
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                boxShadow:
                  confettiGuestId === current.id
                    ? "0 4px 28px rgba(37, 211, 102, 0.65)"
                    : "0 4px 14px rgba(37, 211, 102, 0.3)",
                transition: "box-shadow 0.3s ease",
              }}
            >
              {sendingWhatsApp ? (
                <Loader2 className="spin" size={20} />
              ) : (
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" />
                  <path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
                </svg>
              )}
              Enviar pelo WhatsApp
            </button>
            {confettiGuestId === current.id &&
              [
                { tx: "-45px", ty: "-55px", c: "#FFD700", d: "0s" },
                { tx: "45px", ty: "-55px", c: "#FF6B6B", d: "0.04s" },
                { tx: "-60px", ty: "0px", c: "#25D366", d: "0.02s" },
                { tx: "60px", ty: "0px", c: "#4FC3F7", d: "0.05s" },
                { tx: "-35px", ty: "48px", c: "#A78BFA", d: "0.01s" },
                { tx: "35px", ty: "48px", c: "#F472B6", d: "0.03s" },
                { tx: "0px", ty: "-65px", c: "#34D399", d: "0.02s" },
                { tx: "0px", ty: "58px", c: "#FB923C", d: "0.04s" },
              ].map((p, i) => (
                <span
                  key={i}
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background: p.c,
                    animation: `confettiBurst 0.75s ease-out ${p.d} forwards`,
                    pointerEvents: "none",
                    ["--tx" as string]: p.tx,
                    ["--ty" as string]: p.ty,
                  }}
                />
              ))}
          </div>

          {/* SMS button with confetti burst */}
          <div
            style={{
              position: "relative",
              flex: 1,
              minWidth: "200px",
              display: "flex",
              alignItems: "stretch",
            }}
          >
            <button
              type="button"
              disabled={sendingSMS}
              onClick={() => handleBroadcastSMSSend(current)}
              className="btn queue-action-btn btn-primary"
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                boxShadow:
                  confettiGuestId === current.id
                    ? "0 4px 28px hsl(var(--p)/0.65)"
                    : "0 4px 14px hsl(var(--p)/0.3)",
                transition: "box-shadow 0.3s ease",
              }}
            >
              {sendingSMS ? <Loader2 className="spin" size={20} /> : <Send size={20} />}
              Enviar por SMS
            </button>
          </div>

          {sharedGuestIds.includes(current.id) ? (
            <button
              type="button"
              onClick={() => {
                unmarkAsShared(current.id);
                onSuccess(`${current.name} desmarcado como enviado!`);
              }}
              className="btn btn-ghost queue-action-btn"
              style={{
                flex: 1,
                minWidth: "160px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                color: "hsl(var(--fg2)/0.65)",
              }}
            >
              <X size={16} /> Marcar como Não Enviado
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                markAsShared(current.id);
                onSuccess(`${current.name} marcado como enviado!`);
                startAutoAdvance();
              }}
              className="btn btn-ghost queue-action-btn"
              style={{
                flex: 1,
                minWidth: "160px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
              }}
            >
              Marcar como Enviado
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              cancelAutoAdvance();
              setQueueIndex((prev) => Math.min(prev + 1, activeQueue.length - 1));
            }}
            disabled={queueIndex >= activeQueue.length - 1}
            className="btn btn-ghost queue-action-btn"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4rem",
              flexShrink: 0,
              padding: "0.75rem 1.1rem",
              color: "hsl(var(--fg2))",
            }}
            title="Saltar este convidado"
          >
            <ChevronRight size={16} /> Saltar
          </button>
        </div>

        {/* Pagination + countdown */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "0.65rem",
            marginTop: "0.5rem",
          }}
        >
          {autoAdvanceCountdown !== null && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.75rem",
                padding: "0.45rem 1.25rem",
                background: "hsl(145 60% 50% / 0.08)",
                border: "1px solid hsl(145 60% 50% / 0.25)",
                borderRadius: "999px",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: "hsl(145 60% 38%)",
              }}
            >
              <Check size={14} />
              <span>Enviado! A avançar em {autoAdvanceCountdown}s...</span>
              <button
                type="button"
                onClick={cancelAutoAdvance}
                style={{
                  background: "hsl(var(--fg2)/0.1)",
                  border: "1px solid hsl(var(--fg2)/0.2)",
                  borderRadius: "999px",
                  padding: "0.15rem 0.65rem",
                  cursor: "pointer",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  color: "hsl(var(--fg2))",
                  marginLeft: "0.15rem",
                }}
              >
                Cancelar
              </button>
            </div>
          )}
          <div
            className="queue-pagination-row"
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <button
              type="button"
              disabled={queueIndex === 0}
              onClick={() => {
                cancelAutoAdvance();
                setQueueIndex((prev) => prev - 1);
              }}
              className="btn btn-ghost queue-page-btn"
              style={{
                padding: "0.5rem 1rem",
                fontSize: "0.85rem",
                borderRadius: "999px",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              Anterior
            </button>
            {activeQueue[queueIndex + 1] ? (
              <span
                style={{
                  fontSize: "0.72rem",
                  color: "hsl(var(--fg2)/0.7)",
                  fontWeight: 500,
                  textAlign: "center",
                  padding: "0 0.5rem",
                }}
              >
                Próximo:{" "}
                <strong style={{ color: "hsl(var(--fg))" }}>
                  {activeQueue[queueIndex + 1].name}
                </strong>
              </span>
            ) : (
              <span
                style={{
                  fontSize: "0.72rem",
                  color: "hsl(var(--fg2)/0.5)",
                  fontWeight: 500,
                }}
              >
                Último da fila
              </span>
            )}
            <button
              type="button"
              disabled={queueIndex >= activeQueue.length - 1}
              onClick={() => {
                cancelAutoAdvance();
                setQueueIndex((prev) => prev + 1);
              }}
              className="btn btn-ghost queue-page-btn"
              style={{
                padding: "0.5rem 1rem",
                fontSize: "0.85rem",
                borderRadius: "999px",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              Seguinte
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
