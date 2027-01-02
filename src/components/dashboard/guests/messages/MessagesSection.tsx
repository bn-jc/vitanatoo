"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { useToast } from "@/components/ui/Toast";
import { resendRsvpReplies, saveInvitation, type Guest } from "@/lib/invitations";
import { guestTemplate, planBulkSend } from "@/lib/guests/messageTemplates";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import { useMessageBuckets } from "@/hooks/guests/useMessageBuckets";
import { useMessageSelection } from "@/hooks/guests/useMessageSelection";
import { useSendMessage } from "@/hooks/guests/useSendMessage";
import { useOwnWhatsAppSend } from "@/hooks/guests/useOwnWhatsAppSend";
import { useBulkRun } from "@/hooks/guests/useBulkRun";
import { usePagination } from "@/hooks/usePagination";
import { canReceiveRegistryMessage, registryTemplate, thankYouTemplate } from "@/lib/whatsapp-templates";
import { isBirthday } from "@/lib/invitation-types";
import { isRegistryRevealed } from "@/lib/registry-reveal";
import { formatDate } from "@/lib/date-utils";
import MessageCategoryPills from "./MessageCategoryPills";
import MessageBucketHint from "./MessageBucketHint";
import MessageSearchBar from "./MessageSearchBar";
import { PHONE_WIDTH, useMediaQuery } from "@/hooks/useMediaQuery";
import MessageListTable from "./MessageListTable";
import MessageListMobileCard from "./MessageListMobileCard";
import MessageListEmptyState from "./MessageListEmptyState";
import MessageSelectionToolbar from "./MessageSelectionToolbar";
import SendMessageModal from "./SendMessageModal";
import BulkSendProgressModal from "./BulkSendProgressModal";
import AutoReminderNotice from "./AutoReminderNotice";
import AutoThankYouNotice from "./AutoThankYouNotice";
import RsvpReplyQueueNotice from "./RsvpReplyQueueNotice";
import RegistryMessageCard from "./RegistryMessageCard";
import MessagePagination from "./MessagePagination";
import { DraftNotice, MessagesStyles, OwnWhatsAppNotice, SendAllBanner, TemplatesInfo } from "./MessagesNotices";
import GuestGroupFilter from "../GuestGroupFilter";
import { NoGuestsYet } from "../GuestListEmptyStates";
import { UNGROUPED_FILTER, UNGROUPED_LABEL } from "@/lib/guests/groups";
import { getRegistrySendState, showsRegistryCard } from "@/lib/guests/registryMessage";
import { canGetThankYou, canSendThankYouNow } from "@/lib/thank-you-notifications";
import { useWhatsAppStatus } from "@/hooks/guests/useWhatsAppStatus";
import { Gift, Heart, Send } from "lucide-react";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import { eventPathSegment } from "@/lib/customer-handle";

const CATEGORY_LABEL: Record<string, string> = {
  NOT_SENT: "não enviados",
  NUDGE: "lembretes",
  OPENED: "viram sem resposta",
  CONFIRMED: "confirmados",
  FAILED: "falhados",
  ALL: "todos",
};

const PAGE_SIZE = 10;
const FEW_GUESTS = 5;

const FREE_SENDS_BY_HAND = "No plano Grátis, envie a cada convidado com o botão \"Enviar\", que abre o seu próprio WhatsApp.";
const WHATSAPP_MISSING = "O WhatsApp ainda não está ligado, por isso as mensagens não seriam enviadas. Use \"Exportar\" ou copie o link de cada convidado.";

export default function MessagesSection() {
  const { success, error, info } = useToast();
  const {
    inv,
    setInv,
    guests,
    groups,
    tables,
    refreshData,
    loadLogs,
    togglePublish,
    editGuest,
    setConfirmModal,
    setActiveSection,
  } = useGuestContext();
  const { mode } = useInstance();
  const whatsAppState = useWhatsAppStatus();
  // Only a definite "not set up" blocks sending: with no WhatsApp the
  // server only pretends to send, and the guest would be marked contacted.
  // On the free plan (src/lib/plans.ts) the owner sends from their own
  // WhatsApp in the same way.
  const free = !!inv && isFreeEvent(mode, inv);
  const whatsAppMissing = free || whatsAppState === "not_configured";
  const cannotSend = free ? FREE_SENDS_BY_HAND : WHATSAPP_MISSING;
  // The overview's "N envios falharam" opens straight on them.
  const searchParams = useSearchParams();
  const phone = useMediaQuery(PHONE_WIDTH);
  const isDraft = inv?.status !== "PUBLISHED";

  const { filter, setFilter, searchTerm, setSearchTerm, counts, bucketGuests, bucketAllGroups, groupGuests, groupFilter, setGroupFilter } = useMessageBuckets(guests, searchParams?.get("lista") === "falharam" ? "FAILED" : undefined);
  const { selectedIds, selectedGuests, isAllSelected, toggle, toggleAll, clear } = useMessageSelection(bucketGuests);

  // Back to page 1 whenever the bucket/search results change.
  const pagination = usePagination(bucketGuests, PAGE_SIZE);
  const pageGuests = pagination.pageItems;

  const [sendModalGuest, setSendModalGuest] = useState<Guest | null>(null);
  const [markingManual, setMarkingManual] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  // Bumped after queuing resends, so the waiting-replies notice looks again,
  // knowing whether the server started sending them.
  const [replyQueue, setReplyQueue] = useState({ version: 0, sending: false });

  const { sendOne } = useSendMessage();
  const bulkRun = useBulkRun();
  const { bulkSend } = bulkRun;

  // The invitation's part of every guest link ("ayla/aniversario" on the shared app).
  const eventSlug = inv ? eventPathSegment(inv) : "";

  const afterSend = async () => {
    await refreshData();
    await loadLogs();
  };

  // What a guest marked as contacted was sent by hand is the same text as their WhatsApp template.
  const { messageFor: resolveMessage, sendFromOwnWhatsApp } = useOwnWhatsAppSend({ inv, guests, tables, ask: setConfirmModal, afterSend });

  // Refresh guest contact status once a bulk run ends, including a
  // cancelled one: some guests were already messaged by then.
  useEffect(() => {
    if (bulkSend.finished) {
      afterSend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulkSend.finished]);

  // Whether a WhatsApp send can go now. Guest links don't open while the
  // invitation is a draft, so sending first asks to publish; with no
  // WhatsApp set up nothing would really go.
  const canSendNow = () => {
    if (isDraft) { togglePublish(); return false; }
    if (whatsAppMissing) { error(cannotSend); return false; }
    return true;
  };

  const openSend = (guest: Guest) => {
    if (isDraft) { togglePublish(); return; }
    if (whatsAppMissing) { sendFromOwnWhatsApp(guest); return; }
    setSendModalGuest(guest);
  };

  const handleSingleSend = async (guest: Guest) => {
    const ok = await sendOne(guest, "WHATSAPP");
    if (ok) success(`Mensagem enviada para ${guest.name}!`);
    // A failed attempt is logged too, and moves the guest to "Falhou".
    await afterSend();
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
    if (!canSendNow()) return;
    setResendingConfirmation(true);
    try {
      const result = await resendRsvpReplies(inv.id, eligibleForWhatsApp.map((g) => g.id));
      if ("error" in result) { error(result.error); return; }
      const what = result.queued === 1 ? "1 confirmação" : `${result.queued} confirmações`;
      if (result.sending) success(`${what} a reenviar. Pode sair desta página.`);
      else info(`O WhatsApp não está ligado agora: ${what} em espera, saem quando ele voltar.`);
      clear();
      setReplyQueue((q) => ({ version: q.version + 1, sending: result.sending }));
    } finally {
      setResendingConfirmation(false);
    }
  };

  // "Reenviar convite": the invitation again, not the reminder, to selected
  // guests who haven't answered, for those who lost or never saw it.
  const eligibleForInviteResend = eligibleForWhatsApp.filter((g) => g.status === "PENDING");
  const canResendInvite = filter === "NUDGE" || filter === "OPENED";
  const handleResendInvite = () => {
    const toSend = eligibleForInviteResend;
    if (toSend.length === 0) return;
    if (!canSendNow()) return;
    const n = toSend.length;
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Send,
      title: n === 1 ? "Reenviar o convite a 1 convidado?" : `Reenviar o convite a ${n} convidados?`,
      description: "Recebem outra vez o convite, com a imagem e os botões para responder, em vez do lembrete. Use-o para quem perdeu ou não viu o primeiro.",
      confirmText: "Reenviar",
      onConfirm: () => {
        bulkRun.start(toSend, { resendInvite: true });
      },
    });
  };

  // "Lista de presentes": tells the selected guests the gift list is ready at
  // the couple's shop. Never before the invitation: only to guests who
  // confirmed or were already reached.
  // Never twice: guests who already got it are left out (their rows say when).
  const canGetRegistry = eligibleForWhatsApp.filter((g) => canReceiveRegistryMessage(g, g.lastMessageStatus === "SENT"));
  const eligibleForRegistry = canGetRegistry.filter((g) => !g.registryNotifiedAt);
  const handleSendRegistry = () => {
    const already = canGetRegistry.length - eligibleForRegistry.length;
    const cannot = selectedGuests.length - canGetRegistry.length;
    const note = [
      already > 0 && (already === 1 ? "1 selecionado já a recebeu e fica de fora." : `${already} selecionados já a receberam e ficam de fora.`),
      cannot > 0 && `${cannot === 1 ? "1 selecionado fica" : `${cannot} selecionados ficam`} de fora: sem telemóvel, recusaram, ou ainda não receberam o convite.`,
    ].filter(Boolean).join(" ");
    confirmSendRegistry(eligibleForRegistry, note || undefined);
  };

  // From the gift-list card: everyone who can get it and hasn't yet.
  const handleSendRegistryToPending = (pending: Guest[], waiting: number) =>
    confirmSendRegistry(
      pending,
      waiting > 0 ? (waiting === 1 ? "1 convidado sem resposta fica de fora até receber o convite." : `${waiting} convidados sem resposta ficam de fora até receberem o convite.`) : undefined,
    );

  const saveRegistryStore = async (store: string): Promise<boolean> => {
    if (!inv) return false;
    const saved = await saveInvitation({ ...inv, registryStore: store });
    if (!saved) { error("Não foi possível guardar a loja. Tente novamente."); return false; }
    setInv({ ...inv, registryStore: store });
    return true;
  };

  const confirmSendRegistry = (toSend: Guest[], note?: string) => {
    if (toSend.length === 0) return;
    if (!canSendNow()) return;
    if (!inv) return;
    // The message says the list is available: never while the invitation hides it.
    if (!inv.registryStore?.trim()) { error("Indique primeiro a loja da lista de presentes, em Editar › Lista de Presentes."); return; }
    if (!inv.showRegistry) { error("A lista de presentes está desligada no convite. Ligue-a em Editar › Lista de Presentes antes de avisar os convidados."); return; }
    if (!isRegistryRevealed(inv)) { error(`A lista de presentes só aparece no convite a partir de ${formatDate(inv.registryRevealDate)}. Avise os convidados a partir desse dia.`); return; }
    const n = toSend.length;
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Gift,
      title: n === 1 ? "Enviar a lista de presentes a 1 convidado?" : `Enviar a lista de presentes a ${n} convidados?`,
      description: n === 1 ? "Recebe esta mensagem por WhatsApp:" : "Cada um recebe esta mensagem por WhatsApp, com o seu nome:",
      preview: registryTemplate(inv, toSend[0])?.preview,
      note,
      confirmText: "Enviar",
      onConfirm: () => {
        bulkRun.start(toSend, { registry: true });
      },
    });
  };

  // "Enviar agora" on the thank-you notice: the post-wedding thank-you to the
  // confirmed guests it hasn't reached yet, without waiting for the automatic one.
  const handleSendThankYou = (toSend: Guest[], leftOut?: string) => {
    if (toSend.length === 0 || !inv) return;
    if (!canSendNow()) return;
    const n = toSend.length;
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Heart,
      title: n === 1 ? "Enviar o agradecimento a 1 convidado?" : `Enviar o agradecimento a ${n} convidados?`,
      description: n === 1 ? "Recebe esta mensagem por WhatsApp:" : "Cada um recebe esta mensagem por WhatsApp, com o seu nome:",
      preview: thankYouTemplate(inv, toSend[0]).preview,
      note: [leftOut, "Cada convidado recebe-o uma única vez: o agradecimento automático já não lhes volta a ser enviado."].filter(Boolean).join(" "),
      confirmText: "Enviar",
      onConfirm: () => {
        bulkRun.start(toSend, { thankYou: true });
      },
    });
  };

  // "Agradecimento (N)" on the selection bar: the thank-you to only the
  // ticked guests (one, a few, or the owner themselves as a test).
  const eligibleForThankYou = selectedGuests.filter(canGetThankYou);
  const thankYouOpen = !!inv && canSendThankYouNow(inv.eventDate);
  const handleSendThankYouSelected = () => {
    const already = selectedGuests.filter((g) => g.thankYouNotifiedAt).length;
    const cannot = selectedGuests.length - eligibleForThankYou.length - already;
    const leftOut = [
      already > 0 && (already === 1 ? "1 selecionado já o recebeu e fica de fora." : `${already} selecionados já o receberam e ficam de fora.`),
      cannot > 0 && (cannot === 1 ? "1 selecionado fica de fora: sem telemóvel ou não confirmou." : `${cannot} selecionados ficam de fora: sem telemóvel ou não confirmaram.`),
    ].filter(Boolean).join(" ");
    handleSendThankYou(eligibleForThankYou, leftOut || undefined);
  };

  // "Enviar por WhatsApp (N)" on the selection bar. The selection can span
  // pages and lists, so it says what goes out, and to whom not, before sending.
  const handleBulkWhatsApp = () => {
    if (!canSendNow()) return;
    const { toSend, leftOut } = planBulkSend(selectedGuests);
    const n = toSend.length;
    if (n === 0) { info(`Nada para enviar. ${leftOut}`); return; }
    const details = toSend.filter((g) => g.status === "CONFIRMED").length;
    const reminders = toSend.filter((g) => g.status === "PENDING" && g.lastMessageStatus === "SENT").length;
    const invites = n - details - reminders;
    const kinds = [
      invites > 0 && (invites === 1 ? "1 convite" : `${invites} convites`),
      reminders > 0 && (reminders === 1 ? "1 lembrete" : `${reminders} lembretes`),
      details > 0 && `a informação do dia a ${details === 1 ? "1 confirmado" : `${details} confirmados`}`,
    ].filter((k): k is string => !!k);
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Send,
      title: n === 1 ? `Enviar mensagem a ${toSend[0].name}?` : `Enviar ${n} mensagens por WhatsApp?`,
      description: n === 1
        ? "Recebe esta mensagem por WhatsApp:"
        : `Cada convidado recebe o modelo que corresponde à sua situação: ${kinds.length > 1 ? `${kinds.slice(0, -1).join(", ")} e ${kinds[kinds.length - 1]}` : kinds[0]}.`,
      preview: n === 1 && inv ? guestTemplate(inv, toSend[0], { tables })?.preview : undefined,
      note: leftOut || undefined,
      confirmText: "Enviar",
      onConfirm: () => bulkRun.start(toSend),
    });
  };

  // "Enviar a todos": everyone in the current list who has a phone, without
  // having to select them first (or page through them).
  const { toSend: bucketToSend, leftOut: bucketLeftOut } = planBulkSend(bucketGuests);
  // To confirmed guests it's the day's details ("Aproxima-se o casamento…"), so
  // not from the day itself on: the thank-you notice takes over then.
  const isDayDetails = filter === "CONFIRMED";
  const canSendAll = filter !== "ALL" && !(isDayDetails && thankYouOpen) && bucketToSend.length > 0;
  const sendAllNoun = filter === "NUDGE" ? "lembrete" : filter === "OPENED" ? "mensagem" : "convite";
  const sendAllTemplate = filter === "NUDGE" ? "lembrete" : filter === "OPENED" ? "lembrete, ou convite a quem ainda não o recebeu" : "convite, com a imagem e os botões para responder";
  const handleSendAll = () => {
    if (!canSendNow()) return;
    const n = bucketToSend.length;
    if (isDayDetails) {
      setConfirmModal({
        show: true,
        tone: "primary",
        icon: Send,
        title: n === 1 ? "Enviar a informação do dia a 1 convidado?" : `Enviar a informação do dia a ${n} convidados?`,
        description: n === 1 ? "Recebe esta mensagem por WhatsApp, com o botão para o seu convite:" : "Cada um recebe esta mensagem por WhatsApp, com o seu nome e o botão para o seu convite:",
        preview: inv ? guestTemplate(inv, bucketToSend[0], { tables })?.preview : undefined,
        note: [
          bucketLeftOut,
          "Quem já a recebeu volta a recebê-la.",
        ].filter(Boolean).join(" "),
        confirmText: "Enviar",
        onConfirm: () => bulkRun.start(bucketToSend),
      });
      return;
    }
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Send,
      title: `Enviar ${n} ${n === 1 ? sendAllNoun : `${sendAllNoun}s`} por WhatsApp?`,
      description: `Cada convidado recebe o modelo aprovado (${sendAllTemplate}) com o seu link pessoal. Pode acompanhar o envio e repetir os que falharem.`,
      note: bucketLeftOut || undefined,
      confirmText: "Enviar",
      onConfirm: () => bulkRun.start(bucketToSend),
    });
  };

  const handleCloseBulkProgress = () => {
    bulkRun.close();
    clear();
  };

  const exportSource = selectedGuests.length > 0 ? selectedGuests : bucketGuests;
  const exportLabelText =
    selectedGuests.length > 0
      ? `Exportar Selecionados (${selectedGuests.length})`
      : `Exportar (${bucketGuests.length})`;

  const handleExport = () => {
    if (!inv) return;
    const exported = exportMassSendingCsv({
      inv,
      guests: exportSource,
      tables,
      label: selectedGuests.length > 0 ? "selecionados" : CATEGORY_LABEL[filter],
    });
    if (!exported) {
      error("Não há convidados para exportar.");
      return;
    }
    success("Lista exportada com sucesso!");
  };

  if (!inv) return null;

  // Nobody to write to yet: not a word about lists, publishing or how it sends.
  if (guests.length === 0) return <NoGuestsYet onAdd={() => setActiveSection("guests")} />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <MessagesStyles />

      {groups.length > 0 && (
        <GuestGroupFilter guests={bucketAllGroups} groups={groups} groupFilter={groupFilter} setGroupFilter={setGroupFilter} countMode="guests" allLabel="Todos os grupos" />
      )}
      <MessageCategoryPills counts={counts} filter={filter} onFilterChange={setFilter} />
      {/* By hand, the notice below already says what sending does. */}
      {!(whatsAppMissing && !isDraft && filter === "NOT_SENT") && <MessageBucketHint filter={filter} byHand={whatsAppMissing} />}

      {/* One at a time: publish first, then how sending works. */}
      {isDraft && <DraftNotice onPublish={togglePublish} />}
      {!isDraft && whatsAppMissing && <OwnWhatsAppNotice planOf={free ? inv.id : undefined} />}

      {canSendAll && !whatsAppMissing && selectedIds.length === 0 && (
        <SendAllBanner count={bucketToSend.length} what={isDayDetails ? "a informação do dia" : filter === "OPENED" ? "a mensagem" : `o ${sendAllNoun}`} onSend={handleSendAll} />
      )}

      {!whatsAppMissing && <TemplatesInfo />}
      {!free && showsRegistryCard(inv) && (
        <RegistryMessageCard
          inv={inv}
          guests={groupGuests}
          groupName={groupFilter === "ALL" ? undefined : groupFilter === UNGROUPED_FILTER ? UNGROUPED_LABEL.toLowerCase() : groups.find((g) => g.id === groupFilter)?.name}
          onSaveStore={saveRegistryStore}
          onSend={handleSendRegistryToPending}
        />
      )}
      {!free && <RsvpReplyQueueNotice key={replyQueue.version} invitationId={inv.id} whatsAppState={whatsAppState} sendingStarted={replyQueue.sending} />}
      {!free && filter === "NUDGE" && <AutoReminderNotice inv={inv} />}
      {!free && filter === "CONFIRMED" && <AutoThankYouNotice inv={inv} guests={guests} onSend={(pending) => handleSendThankYou(pending)} />}

      {/* On a phone, a handful of guests needs no search: their "Enviar" comes up instead. */}
      <div className={guests.length <= FEW_GUESTS ? "msg-wide-only" : undefined}>
      <MessageSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onExport={handleExport}
        exportDisabled={bucketGuests.length === 0}
        exportLabel={exportLabelText}
      />
      </div>

      {bucketGuests.length === 0 ? (
        <MessageListEmptyState searchTerm={searchTerm} filter={filter} />
      ) : (
        <>
          {!phone && <MessageListTable
            eventSlug={eventSlug}
            guests={pageGuests}
            selectedIds={selectedIds}
            isAllSelected={isAllSelected}
            onToggle={toggle}
            onToggleAll={toggleAll}
            onSend={openSend}
          />}
          {phone && <div className="guest-cards">
            {bucketGuests.length > 1 && <label className="glass msg-select-all">
              <input className="custom-checkbox" type="checkbox" checked={isAllSelected} onChange={toggleAll} />
              <span>{isAllSelected ? "Todos selecionados" : "Selecionar todos"} ({bucketGuests.length})</span>
            </label>}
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
          </div>}

          <MessagePagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            onPrevious={pagination.previous}
            onNext={pagination.next}
          />
        </>
      )}

      <MessageSelectionToolbar
        count={selectedIds.length}
        byHandOnly={free}
        whatsappEligibleCount={eligibleForWhatsApp.length}
        onSendWhatsApp={handleBulkWhatsApp}
        onMarkManual={handleBulkMarkManual}
        markingManual={markingManual}
        onResendConfirmation={filter === "CONFIRMED" ? handleResendConfirmation : undefined}
        resendingConfirmation={resendingConfirmation}
        onResendInvite={canResendInvite ? handleResendInvite : undefined}
        resendInviteCount={eligibleForInviteResend.length}
        // Only while it can go: the card above says what's missing.
        onSendRegistry={!isBirthday(inv) && getRegistrySendState(inv, guests).kind === "ready" ? handleSendRegistry : undefined}
        registryCount={eligibleForRegistry.length}
        onSendThankYou={filter === "CONFIRMED" ? handleSendThankYouSelected : undefined}
        thankYouCount={eligibleForThankYou.length}
        thankYouOpen={thankYouOpen}
        onClear={clear}
      />

      {sendModalGuest && (
        <SendMessageModal
          guest={sendModalGuest}
          onClose={() => setSendModalGuest(null)}
          onSend={handleSingleSend}
          onEditGuest={() => editGuest(sendModalGuest.id)}
        />
      )}

      {bulkRun.showProgress && (
        <BulkSendProgressModal
          guests={bulkRun.guests}
          statuses={bulkSend.statuses}
          running={bulkSend.running}
          done={bulkSend.done}
          cancelled={bulkSend.cancelled}
          sentCount={bulkSend.sentCount}
          failedCount={bulkSend.failedCount}
          onCancel={bulkSend.cancel}
          onClose={handleCloseBulkProgress}
          onRetryFailed={bulkRun.retryFailed}
        />
      )}

    </div>
  );
}
