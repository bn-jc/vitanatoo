"use client";
import React, { useState } from "react";
import { useParams } from "next/navigation";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/layout";
import { useToast } from "@/components/ui/Toast";
import { RECOMMENDATIONS_BY_TYPE } from "@/lib/whatsapp-templates";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import BroadcastCategoryFilter from "@/components/dashboard/guests/broadcast/BroadcastCategoryFilter";
import BroadcastSearchBar from "@/components/dashboard/guests/broadcast/BroadcastSearchBar";
import TemplateEditorDrawer from "@/components/dashboard/guests/broadcast/TemplateEditorDrawer";
import QueueEmptyState from "@/components/dashboard/guests/broadcast/QueueEmptyState";
import ActiveQueueCard from "@/components/dashboard/guests/broadcast/ActiveQueueCard";
import { useBroadcastQueue } from "@/hooks/guests/useBroadcastQueue";
import { useAutoAdvance } from "@/hooks/guests/useAutoAdvance";
import { useSwipeNavigation } from "@/hooks/guests/useSwipeNavigation";
import { useBroadcastSend } from "@/hooks/guests/useBroadcastSend";

export default function BroadcastSection() {
  const { id } = useParams<{ id: string }>();
  const { success, error } = useToast();
  const {
    inv,
    guests,
    sharedGuestIds,
    waTemplate,
    setWaTemplate,
    nudgeTemplate,
    setNudgeTemplate,
    infoTemplate,
    setInfoTemplate,
    markAsShared,
    unmarkAsShared,
    loadLogs,
  } = useGuestContext();

  const {
    broadcastFilter,
    setBroadcastFilter,
    broadcastSearchTerm,
    setBroadcastSearchTerm,
    queueIndex,
    setQueueIndex,
    activeQueue,
  } = useBroadcastQueue(guests, sharedGuestIds);
  const [showTemplateDrawer, setShowTemplateDrawer] = useState(false);
  const { autoAdvanceCountdown, startAutoAdvance, cancelAutoAdvance } = useAutoAdvance(
    activeQueue.length,
    setQueueIndex
  );

  const [wizardCategory, setWizardCategory] = useState("formal");
  const [wizardTemplateIndex, setWizardTemplateIndex] = useState(0);

  const handleBroadcastFilterChange = (filter: typeof broadcastFilter) => {
    setBroadcastFilter(filter);
    setQueueIndex(0);
    cancelAutoAdvance();
    const activeRecs =
      RECOMMENDATIONS_BY_TYPE[filter] || RECOMMENDATIONS_BY_TYPE.NOT_SENT;
    if (!activeRecs.some((c) => c.id === wizardCategory)) {
      setWizardCategory(activeRecs[0]?.id || "formal");
    }
    setWizardTemplateIndex(0);
  };

  const {
    sentOverlayGuestId,
    swipeHintShown,
    dismissSwipeHint,
    confettiGuestId,
    sendingSMS,
    sendingWhatsApp,
    handleBroadcastWhatsAppShare,
    handleBroadcastSMSSend,
  } = useBroadcastSend({
    invitationId: id,
    broadcastFilter,
    waTemplate,
    nudgeTemplate,
    infoTemplate,
    sharedGuestIds,
    markAsShared,
    loadLogs,
    startAutoAdvance,
    onSuccess: success,
    onError: error,
  });

  const { handleTouchStart, handleTouchEnd } = useSwipeNavigation(
    queueIndex,
    activeQueue.length,
    setQueueIndex
  );

  if (!inv) return null;

  const currentGuest = activeQueue[queueIndex] || null;

  const handleExportMassSendingCSV = () => {
    const exported = exportMassSendingCsv({
      invitationId: id,
      guests: activeQueue,
      broadcastFilter,
      waTemplate,
      nudgeTemplate,
      infoTemplate,
      sharedGuestIds,
    });

    if (!exported) {
      error("A fila de trabalho está vazia.");
      return;
    }

    success("Fila de envio exportada com sucesso!");
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
        {/* Category Filter — Horizontal scrollable pill row */}
        <BroadcastCategoryFilter
          guests={guests}
          sharedGuestIds={sharedGuestIds}
          broadcastFilter={broadcastFilter}
          onFilterChange={handleBroadcastFilterChange}
        />

        <BroadcastSearchBar
          searchTerm={broadcastSearchTerm}
          onSearchChange={(value) => {
            setBroadcastSearchTerm(value);
            setQueueIndex(0);
          }}
          onExport={handleExportMassSendingCSV}
          exportDisabled={activeQueue.length === 0}
          onEditTemplate={() => setShowTemplateDrawer(true)}
        />

        {/* Template Drawer Overlay */}
        <TemplateEditorDrawer
          show={showTemplateDrawer}
          onClose={() => setShowTemplateDrawer(false)}
          invitationId={id}
          broadcastFilter={broadcastFilter}
          currentGuest={currentGuest}
          wizardCategory={wizardCategory}
          setWizardCategory={setWizardCategory}
          wizardTemplateIndex={wizardTemplateIndex}
          setWizardTemplateIndex={setWizardTemplateIndex}
          waTemplate={waTemplate}
          setWaTemplate={setWaTemplate}
          nudgeTemplate={nudgeTemplate}
          setNudgeTemplate={setNudgeTemplate}
          infoTemplate={infoTemplate}
          setInfoTemplate={setInfoTemplate}
          onTemplateApplied={() => success("Modelo aplicado!")}
        />

        {/* Active Queue Card Engine */}
        {activeQueue.length === 0 ? (
          <QueueEmptyState searchTerm={broadcastSearchTerm} broadcastFilter={broadcastFilter} />
        ) : (
          <ActiveQueueCard
            currentGuest={currentGuest}
            activeQueue={activeQueue}
            queueIndex={queueIndex}
            setQueueIndex={setQueueIndex}
            invitationId={id}
            broadcastFilter={broadcastFilter}
            waTemplate={waTemplate}
            nudgeTemplate={nudgeTemplate}
            infoTemplate={infoTemplate}
            sharedGuestIds={sharedGuestIds}
            handleTouchStart={handleTouchStart}
            handleTouchEnd={handleTouchEnd}
            sentOverlayGuestId={sentOverlayGuestId}
            swipeHintShown={swipeHintShown}
            dismissSwipeHint={dismissSwipeHint}
            confettiGuestId={confettiGuestId}
            sendingSMS={sendingSMS}
            sendingWhatsApp={sendingWhatsApp}
            handleBroadcastWhatsAppShare={handleBroadcastWhatsAppShare}
            handleBroadcastSMSSend={handleBroadcastSMSSend}
            unmarkAsShared={unmarkAsShared}
            markAsShared={markAsShared}
            onSuccess={success}
            startAutoAdvance={startAutoAdvance}
            cancelAutoAdvance={cancelAutoAdvance}
            autoAdvanceCountdown={autoAdvanceCountdown}
          />
        )}
      </div>
    </>
  );
}
