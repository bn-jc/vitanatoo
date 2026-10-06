"use client";
import { useEffect, useState } from "react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { useToast } from "@/components/ui/Toast";
import { getMessagePreview, type Guest } from "@/lib/invitations";
import { resolveTemplateForGuest, getAutoMessageOverlap } from "@/lib/guests/messageTemplates";
import { formatCoupleNames } from "@/lib/couple-names";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import { useMessageBuckets } from "@/hooks/guests/useMessageBuckets";
import { useMessageSelection } from "@/hooks/guests/useMessageSelection";
import { useSendMessage, useBulkWhatsAppSend } from "@/hooks/guests/useSendMessage";
import MessageCategoryPills from "./MessageCategoryPills";
import MessageSearchBar from "./MessageSearchBar";
import MessageListTable from "./MessageListTable";
import MessageListMobileCard from "./MessageListMobileCard";
import MessageListEmptyState from "./MessageListEmptyState";
import MessageSelectionToolbar from "./MessageSelectionToolbar";
import SendMessageModal from "./SendMessageModal";
import BulkSendProgressModal from "./BulkSendProgressModal";
import TemplateManagerDrawer from "./TemplateManagerDrawer";
import AutoReminderNotice from "./AutoReminderNotice";
import AutoThankYouNotice from "./AutoThankYouNotice";

const CATEGORY_LABEL: Record<string, string> = {
  NOT_SENT: "não enviados",
  NUDGE: "lembretes",
  CONFIRMED: "confirmados",
  FAILED: "falhados",
  ALL: "todos",
};

const PAGE_SIZE = 10;

export default function MessagesSection() {
  const { success, error, info } = useToast();
  const {
    inv,
    guests,
    waTemplate,
    nudgeTemplate,
    infoTemplate,
    savingTemplates,
    saveTemplates,
    refreshData,
    loadLogs,
  } = useGuestContext();

  const templates = { waTemplate, nudgeTemplate, infoTemplate };

  const { filter, setFilter, searchTerm, setSearchTerm, counts, bucketGuests } = useMessageBuckets(guests);
  const { selectedIds, selectedGuests, isAllSelected, toggle, toggleAll, clear } = useMessageSelection(bucketGuests);

  const [page, setPage] = useState(1);
  // Reset to page 1 whenever the bucket/search results change, adjusted
  // during render (not an effect) per https://react.dev/learn/you-might-not-need-an-effect.
  const [prevBucketGuests, setPrevBucketGuests] = useState(bucketGuests);
  if (bucketGuests !== prevBucketGuests) {
    setPrevBucketGuests(bucketGuests);
    setPage(1);
  }
  const totalPages = Math.max(1, Math.ceil(bucketGuests.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageGuests = bucketGuests.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const [showTemplateDrawer, setShowTemplateDrawer] = useState(false);
  const [sendModalGuest, setSendModalGuest] = useState<Guest | null>(null);
  const [showBulkProgress, setShowBulkProgress] = useState(false);
  const [bulkGuests, setBulkGuests] = useState<Guest[]>([]);
  const [markingManual, setMarkingManual] = useState(false);

  const { sendOne } = useSendMessage();
  const bulkSend = useBulkWhatsAppSend();

  const eventSlug = inv?.slug ?? "";
  const coupleNames = formatCoupleNames(inv?.groomName, inv?.brideName, inv?.nameOrder);

  const resolveMessage = (g: Guest) => {
    const template = resolveTemplateForGuest(g, templates);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return getMessagePreview(template, g.name, g.slug ?? "", origin, eventSlug, coupleNames);
  };

  const afterSend = async () => {
    await refreshData();
    await loadLogs();
  };

  // Refresh guest contact status once a bulk run finishes.
  useEffect(() => {
    if (bulkSend.done) {
      afterSend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkSend.done]);

  const handleSingleSend = async (guest: Guest, channel: "WHATSAPP", message: string) => {
    const ok = await sendOne(guest, channel, message);
    if (ok) {
      success(`Mensagem enviada para ${guest.name}!`);
      await afterSend();
    }
    return ok;
  };

  const handleBulkMarkManual = async () => {
    if (selectedGuests.length === 0) return;
    setMarkingManual(true);
    try {
      for (const g of selectedGuests) {
        await sendOne(g, "MANUAL", resolveMessage(g));
      }
      success(`${selectedGuests.length} convidado${selectedGuests.length > 1 ? "s" : ""} marcado${selectedGuests.length > 1 ? "s" : ""} como contactado.`);
      clear();
      await afterSend();
    } finally {
      setMarkingManual(false);
    }
  };

  const eligibleForWhatsApp = selectedGuests.filter((g) => g.phone);

  const handleBulkWhatsApp = () => {
    if (eligibleForWhatsApp.length === 0) return;
    // Leave out guests an automatic message just covered, so nobody gets the
    // same reminder or thank-you twice (see getAutoMessageOverlap).
    const toSend = eligibleForWhatsApp.filter((g) => !getAutoMessageOverlap(g));
    const skipped = eligibleForWhatsApp.length - toSend.length;
    if (skipped > 0) {
      info(
        skipped === 1
          ? "1 convidado ficou de fora: já recebeu a mensagem automática."
          : `${skipped} convidados ficaram de fora: já receberam a mensagem automática.`
      );
    }
    if (toSend.length === 0) return;
    setBulkGuests(toSend);
    setShowBulkProgress(true);
    bulkSend.start(toSend, resolveMessage);
  };

  const handleRetryFailed = () => {
    const failedGuests = bulkGuests.filter((g) => bulkSend.statuses[g.id] === "failed");
    if (failedGuests.length === 0) return;
    bulkSend.start(failedGuests, resolveMessage);
  };

  const handleCloseBulkProgress = () => {
    setShowBulkProgress(false);
    bulkSend.reset();
    clear();
  };

  const exportSource = selectedGuests.length > 0 ? selectedGuests : bucketGuests;
  const exportLabelText =
    selectedGuests.length > 0
      ? `Exportar Selecionados (${selectedGuests.length})`
      : `Exportar (${bucketGuests.length})`;

  const handleExport = () => {
    const exported = exportMassSendingCsv({
      eventSlug,
      guests: exportSource,
      label: selectedGuests.length > 0 ? "selecionados" : CATEGORY_LABEL[filter],
      templates,
      coupleNames,
    });
    if (!exported) {
      error("Não há convidados para exportar.");
      return;
    }
    success("Lista exportada com sucesso!");
  };

  if (!inv) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          .msg-mobile-list-only { display: none; }
          @media (max-width: 768px) {
            .msg-desktop-table-only { display: none !important; }
            .msg-mobile-list-only { display: flex !important; flex-direction: column; gap: 1rem; }
          }
        `,
        }}
      />

      <MessageCategoryPills counts={counts} filter={filter} onFilterChange={setFilter} />

      {filter === "NUDGE" && <AutoReminderNotice inv={inv} />}
      {filter === "CONFIRMED" && <AutoThankYouNotice inv={inv} guests={guests} />}

      <MessageSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onExport={handleExport}
        exportDisabled={bucketGuests.length === 0}
        exportLabel={exportLabelText}
        onEditTemplates={() => setShowTemplateDrawer(true)}
      />

      {bucketGuests.length === 0 ? (
        <MessageListEmptyState searchTerm={searchTerm} filter={filter} />
      ) : (
        <>
          <MessageListTable
            eventSlug={eventSlug}
            guests={pageGuests}
            selectedIds={selectedIds}
            isAllSelected={isAllSelected}
            onToggle={toggle}
            onToggleAll={toggleAll}
            onSend={setSendModalGuest}
          />
          <div className="msg-mobile-list-only">
            {pageGuests.map((g) => (
              <MessageListMobileCard
                key={g.id}
                eventSlug={eventSlug}
                guest={g}
                isSelected={selectedIds.includes(g.id)}
                onToggle={() => toggle(g.id)}
                onSend={() => setSendModalGuest(g)}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", marginTop: "0.25rem" }}>
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  display: "flex", alignItems: "center", gap: "0.35rem",
                  padding: "0.55rem 1.1rem",
                  borderRadius: "999px",
                  border: "1.5px solid hsl(var(--p)/0.2)",
                  background: "transparent",
                  color: "hsl(var(--p))",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: currentPage === 1 ? "not-allowed" : "pointer",
                  opacity: currentPage === 1 ? 0.35 : 1,
                  transition: "opacity 0.2s",
                }}
              >
                ‹ Anteriores
              </button>
              <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", fontWeight: 600, whiteSpace: "nowrap" }}>
                Página {currentPage} de {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{
                  display: "flex", alignItems: "center", gap: "0.35rem",
                  padding: "0.55rem 1.1rem",
                  borderRadius: "999px",
                  border: "1.5px solid hsl(var(--p)/0.2)",
                  background: "transparent",
                  color: "hsl(var(--p))",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: currentPage === totalPages ? "not-allowed" : "pointer",
                  opacity: currentPage === totalPages ? 0.35 : 1,
                  transition: "opacity 0.2s",
                }}
              >
                Seguintes ›
              </button>
            </div>
          )}
        </>
      )}

      <MessageSelectionToolbar
        count={selectedIds.length}
        whatsappEligibleCount={eligibleForWhatsApp.length}
        onSendWhatsApp={handleBulkWhatsApp}
        onMarkManual={handleBulkMarkManual}
        markingManual={markingManual}
        onClear={clear}
      />

      {sendModalGuest && (
        <SendMessageModal
          guest={sendModalGuest}
          eventSlug={eventSlug}
          templates={templates}
          coupleNames={coupleNames}
          onClose={() => setSendModalGuest(null)}
          onSend={handleSingleSend}
        />
      )}

      {showBulkProgress && (
        <BulkSendProgressModal
          guests={bulkGuests}
          statuses={bulkSend.statuses}
          running={bulkSend.running}
          done={bulkSend.done}
          sentCount={bulkSend.sentCount}
          failedCount={bulkSend.failedCount}
          onCancel={bulkSend.cancel}
          onClose={handleCloseBulkProgress}
          onRetryFailed={handleRetryFailed}
        />
      )}

      {showTemplateDrawer && (
        <TemplateManagerDrawer
          eventSlug={eventSlug}
          coupleNames={coupleNames}
          onClose={() => setShowTemplateDrawer(false)}
          templates={templates}
          saving={savingTemplates}
          onSave={async (patch) => {
            const ok = await saveTemplates(patch);
            if (ok) success("Modelos guardados!");
            else error("Erro ao guardar os modelos.");
            return ok;
          }}
        />
      )}
    </div>
  );
}
