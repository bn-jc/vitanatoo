"use client";
import type { Dispatch, SetStateAction, TouchEvent } from "react";
import type { Guest } from "@/lib/invitations";
import { resolveTemplateForGuest, type BroadcastFilter } from "@/lib/guests/messageTemplates";
import BroadcastPhonePreview from "@/components/dashboard/guests/broadcast/BroadcastPhonePreview";
import QueueProgressHeader from "@/components/dashboard/guests/broadcast/QueueProgressHeader";
import QueueGuestInfoCard from "@/components/dashboard/guests/broadcast/QueueGuestInfoCard";
import QueueActionBar from "@/components/dashboard/guests/broadcast/QueueActionBar";
import QueuePaginationFooter from "@/components/dashboard/guests/broadcast/QueuePaginationFooter";

interface ActiveQueueCardProps {
  eventSlug: string;
  currentGuest: Guest | null;
  activeQueue: Guest[];
  queueIndex: number;
  setQueueIndex: Dispatch<SetStateAction<number>>;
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
  eventSlug,
  currentGuest,
  activeQueue,
  queueIndex,
  setQueueIndex,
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

  const path = `/${eventSlug}/${current.slug}`;
  const url = `${window.location.origin}${path}`;
  const template = resolveTemplateForGuest(
    current,
    broadcastFilter,
    { waTemplate, nudgeTemplate, infoTemplate },
    sharedGuestIds
  );
  const finalMsg = template.replace(/\{\{nome\}\}/g, current.name).replace(/\{\{link\}\}/g, url);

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

        <QueueProgressHeader
          broadcastFilter={broadcastFilter}
          activeQueue={activeQueue}
          queueIndex={queueIndex}
        />

        <QueueGuestInfoCard
          guest={current}
          path={path}
          broadcastFilter={broadcastFilter}
          sharedGuestIds={sharedGuestIds}
        />

        <BroadcastPhonePreview guestName={current.name} message={finalMsg} />

        <QueueActionBar
          guest={current}
          sendingSMS={sendingSMS}
          sendingWhatsApp={sendingWhatsApp}
          confettiGuestId={confettiGuestId}
          handleBroadcastWhatsAppShare={handleBroadcastWhatsAppShare}
          handleBroadcastSMSSend={handleBroadcastSMSSend}
          isShared={sharedGuestIds.includes(current.id)}
          markAsShared={markAsShared}
          unmarkAsShared={unmarkAsShared}
          onSuccess={onSuccess}
          startAutoAdvance={startAutoAdvance}
          onSkip={() => {
            cancelAutoAdvance();
            setQueueIndex((prev) => Math.min(prev + 1, activeQueue.length - 1));
          }}
          skipDisabled={queueIndex >= activeQueue.length - 1}
        />

        <QueuePaginationFooter
          activeQueue={activeQueue}
          queueIndex={queueIndex}
          onPrev={() => {
            cancelAutoAdvance();
            setQueueIndex((prev) => prev - 1);
          }}
          onNext={() => {
            cancelAutoAdvance();
            setQueueIndex((prev) => prev + 1);
          }}
          autoAdvanceCountdown={autoAdvanceCountdown}
          cancelAutoAdvance={cancelAutoAdvance}
        />
      </div>
    </div>
  );
}
