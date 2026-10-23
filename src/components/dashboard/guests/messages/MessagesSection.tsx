"use client";
import { useEffect, useState } from "react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { useToast } from "@/components/ui/Toast";
import { getMessagePreview, resendRsvpReplies, type Guest } from "@/lib/invitations";
import { resolveTemplateForGuest, getAutoMessageOverlap, type TemplateField } from "@/lib/guests/messageTemplates";
import { formatCoupleNames } from "@/lib/couple-names";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import { useMessageBuckets } from "@/hooks/guests/useMessageBuckets";
import { useMessageSelection } from "@/hooks/guests/useMessageSelection";
import { useSendMessage, useBulkWhatsAppSend } from "@/hooks/guests/useSendMessage";
import MessageCategoryPills from "./MessageCategoryPills";
import MessageBucketHint from "./MessageBucketHint";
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
import RsvpReplyQueueNotice from "./RsvpReplyQueueNotice";
import { useWhatsAppStatus } from "@/hooks/guests/useWhatsAppStatus";
import WhatsAppTemplatesNote from "@/components/dashboard/WhatsAppTemplatesNote";
import { AlertTriangle, Send } from "lucide-react";

const CATEGORY_LABEL: Record<string, string> = {
  NOT_SENT: "não enviados",
  NUDGE: "lembretes",
  OPENED: "viram sem resposta",
  CONFIRMED: "confirmados",
  FAILED: "falhados",
  ALL: "todos",
};

const PAGE_SIZE = 10;

const BUCKET_FIELD: Partial<Record<string, TemplateField>> = { NOT_SENT: "waTemplate", NUDGE: "nudgeTemplate", CONFIRMED: "infoTemplate" };

const WHATSAPP_MISSING = "O WhatsApp ainda não está ligado, por isso as mensagens não seriam enviadas. Use \"Exportar\" ou copie o link de cada convidado.";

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
    togglePublish,
    editGuest,
    setConfirmModal,
  } = useGuestContext();
  const whatsAppState = useWhatsAppStatus();
  // Only a definite "not set up" blocks sending: with no Evolution API the
  // server only pretends to send, and the guest would be marked contacted.
  const whatsAppMissing = whatsAppState === "not_configured";
  const isDraft = inv?.status !== "PUBLISHED";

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
  const [templateField, setTemplateField] = useState<TemplateField>("waTemplate");
  const openTemplates = (field: TemplateField) => { setTemplateField(field); setShowTemplateDrawer(true); };
  const [sendModalGuest, setSendModalGuest] = useState<Guest | null>(null);
  const [showBulkProgress, setShowBulkProgress] = useState(false);
  const [bulkGuests, setBulkGuests] = useState<Guest[]>([]);
  const [markingManual, setMarkingManual] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  // Bumped after queuing resends, so the waiting-replies notice looks again,
  // knowing whether the server started sending them.
  const [replyQueue, setReplyQueue] = useState({ version: 0, sending: false });

  const { sendOne } = useSendMessage();
  const bulkSend = useBulkWhatsAppSend();

  const eventSlug = inv?.slug ?? "";
  const coupleNames = formatCoupleNames(inv?.groomName, inv?.brideName, inv?.nameOrder);

  const resolveMessage = (g: Guest) => {
    const template = resolveTemplateForGuest(g, templates);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return getMessagePreview(template, g.name, g.slug ?? "", origin, eventSlug, coupleNames, g.companionNames ?? null);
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

  // Guest links don't open while the invitation is a draft, so sending one
  // first asks to publish.
  const openSend = (guest: Guest) => {
    if (isDraft) { togglePublish(); return; }
    if (whatsAppMissing) { error(WHATSAPP_MISSING); return; }
    setSendModalGuest(guest);
  };

  const handleSingleSend = async (guest: Guest, channel: "WHATSAPP", message: string, withImage: boolean) => {
    const ok = await sendOne(guest, channel, message, withImage);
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

  // Goes through the server's reply queue, which paces them like a bulk send
  // and carries on if this page is closed.
  const handleResendConfirmation = async () => {
    if (!inv || eligibleForWhatsApp.length === 0) return;
    if (whatsAppMissing) { error(WHATSAPP_MISSING); return; }
    setResendingConfirmation(true);
    try {
      const result = await resendRsvpReplies(inv.id, eligibleForWhatsApp.map((g) => g.id));
      if ("error" in result) { error(result.error); return; }
      const what = result.queued === 1 ? "1 confirmação" : `${result.queued} confirmações`;
      if (result.sending) success(`${what} a reenviar, com pausas entre mensagens. Pode sair desta página.`);
      else info(`O WhatsApp não está ligado agora: ${what} em espera, saem quando ele voltar.`);
      clear();
      setReplyQueue((q) => ({ version: q.version + 1, sending: result.sending }));
    } finally {
      setResendingConfirmation(false);
    }
  };

  const startBulkWhatsApp = (eligible: Guest[]) => {
    if (eligible.length === 0) return;
    if (isDraft) { togglePublish(); return; }
    if (whatsAppMissing) { error(WHATSAPP_MISSING); return; }
    // Leave out guests an automatic message just covered, so nobody gets the
    // same reminder or thank-you twice (see getAutoMessageOverlap).
    const toSend = eligible.filter((g) => !getAutoMessageOverlap(g));
    const skipped = eligible.length - toSend.length;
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
    bulkSend.start(toSend, resolveMessage, !!inv?.sendInviteImage);
  };

  const handleBulkWhatsApp = () => startBulkWhatsApp(eligibleForWhatsApp);

  // "Enviar a todos": everyone in the current list who has a phone, without
  // having to select them first (or page through them).
  const bucketWithPhone = bucketGuests.filter((g) => g.phone);
  const canSendAll = filter !== "ALL" && filter !== "CONFIRMED" && bucketWithPhone.length > 0;
  const sendAllNoun = filter === "NUDGE" ? "lembrete" : filter === "OPENED" ? "mensagem" : "convite";
  const sendAllTemplate = filter === "NUDGE" ? "Lembrete" : filter === "OPENED" ? "Lembrete, ou Convite a quem ainda não o recebeu" : "Convite";
  const handleSendAll = () => {
    if (isDraft) { togglePublish(); return; }
    if (whatsAppMissing) { error(WHATSAPP_MISSING); return; }
    const n = bucketWithPhone.length;
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Send,
      title: `Enviar ${n} ${n === 1 ? sendAllNoun : `${sendAllNoun}s`} por WhatsApp?`,
      description: `Cada convidado recebe a mensagem do seu modelo (${sendAllTemplate}) com o seu link pessoal${inv?.sendInviteImage ? " e o convite em imagem" : ""}. Pode acompanhar o envio e repetir os que falharem.${bucketGuests.length > n ? ` ${bucketGuests.length - n} sem número de telemóvel ficam de fora.` : ""}`,
      confirmText: "Enviar",
      onConfirm: () => startBulkWhatsApp(bucketWithPhone),
    });
  };

  const handleRetryFailed = () => {
    const failedGuests = bulkGuests.filter((g) => bulkSend.statuses[g.id] === "failed");
    if (failedGuests.length === 0) return;
    bulkSend.start(failedGuests, resolveMessage, !!inv?.sendInviteImage);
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
          .msg-bucket-hint { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.35rem 0.75rem; margin: -0.5rem 0 0; font-size: 0.86rem; line-height: 1.5; color: hsl(var(--fg2)); }
          .msg-bucket-hint strong { color: hsl(var(--fg)); }
          .msg-bucket-hint .guest-bulk-link { display: inline-flex; align-items: center; gap: 0.3rem; text-decoration: none; }
          .msg-notice, .msg-send-all { display: flex; align-items: center; gap: 0.85rem; flex-wrap: wrap; padding: 1rem 1.25rem; border-radius: 1.25rem; font-size: 0.85rem; line-height: 1.5; }
          .msg-notice { border: 1px solid hsl(38 92% 50% / 0.3); background: hsl(38 92% 50% / 0.06); }
          .msg-send-all { border: 1px solid hsl(145 60% 40% / 0.25); background: hsl(145 60% 40% / 0.05); }
          @media (max-width: 640px) { .msg-notice .btn, .msg-send-all .btn { width: 100%; justify-content: center; } }
          @media (max-width: 768px) {
            .msg-desktop-table-only { display: none !important; }
            .msg-mobile-list-only { display: flex !important; flex-direction: column; gap: 1rem; }
          }
        `,
        }}
      />

      <MessageCategoryPills counts={counts} filter={filter} onFilterChange={setFilter} />
      <MessageBucketHint filter={filter} onEditTemplate={openTemplates} />

      {isDraft && (
        <div className="glass msg-notice">
          <AlertTriangle size={18} style={{ color: "hsl(38 92% 50%)", flexShrink: 0 }} />
          <p style={{ margin: 0, flex: 1, minWidth: 200 }}>
            <strong>O convite ainda é um rascunho.</strong> Os links que enviar não abrem até o publicar.
          </p>
          <button type="button" className="btn btn-primary" style={{ color: "white", fontSize: "0.85rem" }} onClick={togglePublish}>
            Publicar agora
          </button>
        </div>
      )}
      {whatsAppMissing && (
        <div className="glass msg-notice">
          <AlertTriangle size={18} style={{ color: "hsl(38 92% 50%)", flexShrink: 0 }} />
          <p style={{ margin: 0, flex: 1, minWidth: 200 }}>
            <strong>O WhatsApp ainda não está ligado.</strong> Para enviar daqui, configure-o (em Editar › Avançado). Até lá, use &quot;Exportar&quot; para enviar do seu telemóvel, ou copie o link de cada convidado e marque-o como contactado.
          </p>
        </div>
      )}

      {canSendAll && !whatsAppMissing && selectedIds.length === 0 && (
        <div className="glass msg-send-all">
          <p style={{ margin: 0, flex: 1, minWidth: 200, fontSize: "0.9rem" }}>
            {bucketWithPhone.length === 1 ? `1 convidado nesta lista pode receber o ${sendAllNoun} por WhatsApp.` : `${bucketWithPhone.length} convidados nesta lista podem receber o ${sendAllNoun} por WhatsApp.`}
            <span style={{ display: "block", fontSize: "0.78rem", color: "hsl(var(--fg2))", marginTop: "0.15rem" }}>Ou escolha alguns na lista para enviar só a esses.</span>
          </p>
          <button type="button" className="btn btn-primary" style={{ color: "white", background: "hsl(145 60% 40%)" }} onClick={handleSendAll}>
            <Send size={16} /> Enviar a todos ({bucketWithPhone.length})
          </button>
        </div>
      )}

      <WhatsAppTemplatesNote>
        O WhatsApp é enviado com os modelos aprovados pela Meta, escolhidos pela situação de cada convidado: o convite (com a imagem e os botões para responder) a quem ainda não o recebeu, o lembrete a quem não respondeu e a informação do dia a quem confirmou. Os textos escritos aqui não se aplicam ao WhatsApp.
      </WhatsAppTemplatesNote>
      <RsvpReplyQueueNotice key={replyQueue.version} invitationId={inv.id} whatsAppState={whatsAppState} sendingStarted={replyQueue.sending} />
      {filter === "NUDGE" && <AutoReminderNotice inv={inv} />}
      {filter === "CONFIRMED" && <AutoThankYouNotice inv={inv} guests={guests} />}

      <MessageSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onExport={handleExport}
        exportDisabled={bucketGuests.length === 0}
        exportLabel={exportLabelText}
        onEditTemplates={() => openTemplates(BUCKET_FIELD[filter] ?? "waTemplate")}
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
            onSend={openSend}
          />
          <div className="msg-mobile-list-only">
            {pageGuests.map((g) => (
              <MessageListMobileCard
                key={g.id}
                eventSlug={eventSlug}
                guest={g}
                isSelected={selectedIds.includes(g.id)}
                onToggle={() => toggle(g.id)}
                onSend={() => openSend(g)}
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
        onResendConfirmation={filter === "CONFIRMED" ? handleResendConfirmation : undefined}
        resendingConfirmation={resendingConfirmation}
        onClear={clear}
      />

      {sendModalGuest && (
        <SendMessageModal
          guest={sendModalGuest}
          eventSlug={eventSlug}
          defaultWithImage={!!inv?.sendInviteImage}
          templates={templates}
          coupleNames={coupleNames}
          onClose={() => setSendModalGuest(null)}
          onSend={handleSingleSend}
          onEditGuest={() => editGuest(sendModalGuest.id)}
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
          nextSendAt={bulkSend.nextSendAt}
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
          initialField={templateField}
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
