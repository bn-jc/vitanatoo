"use client";
import { useEffect, useState } from "react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { useToast } from "@/components/ui/Toast";
import { resendRsvpReplies, type Guest } from "@/lib/invitations";
import { guestMessageText, getAutoMessageOverlap } from "@/lib/guests/messageTemplates";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import { whatsAppShareUrl } from "@/lib/whatsapp-share";
import { useMessageBuckets } from "@/hooks/guests/useMessageBuckets";
import { useMessageSelection } from "@/hooks/guests/useMessageSelection";
import { useSendMessage, useBulkWhatsAppSend, type BulkSendOptions } from "@/hooks/guests/useSendMessage";
import { canReceiveRegistryMessage, registryTemplate, thankYouTemplate } from "@/lib/whatsapp-templates";
import { isRegistryRevealed } from "@/lib/registry-reveal";
import { formatDate } from "@/lib/date-utils";
import MessageCategoryPills from "./MessageCategoryPills";
import MessageBucketHint from "./MessageBucketHint";
import MessageSearchBar from "./MessageSearchBar";
import MessageListTable from "./MessageListTable";
import MessageListMobileCard from "./MessageListMobileCard";
import MessageListEmptyState from "./MessageListEmptyState";
import MessageSelectionToolbar from "./MessageSelectionToolbar";
import SendMessageModal from "./SendMessageModal";
import BulkSendProgressModal from "./BulkSendProgressModal";
import AutoReminderNotice from "./AutoReminderNotice";
import AutoThankYouNotice from "./AutoThankYouNotice";
import RsvpReplyQueueNotice from "./RsvpReplyQueueNotice";
import { useWhatsAppAllowance } from "@/hooks/guests/useWhatsAppAllowance";
import RegistryMessageCard from "./RegistryMessageCard";
import GuestGroupFilter from "../GuestGroupFilter";
import { UNGROUPED_FILTER, UNGROUPED_LABEL } from "@/lib/guests/groups";
import { showsRegistryCard } from "@/lib/guests/registryMessage";
import { canGetThankYou, canSendThankYouNow } from "@/lib/thank-you-notifications";
import { saveInvitation } from "@/lib/invitations";
import { useWhatsAppStatus } from "@/hooks/guests/useWhatsAppStatus";
import { AlertTriangle, Gift, Heart, Send } from "lucide-react";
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


const WHATSAPP_NOT_APPROVED = "O envio por WhatsApp deste convite ainda aguarda a aprovação da Vitana. Entretanto, toque em \"Enviar\" em cada convidado para enviar do seu próprio WhatsApp.";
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
  } = useGuestContext();
  const whatsAppState = useWhatsAppStatus();
  // Only a definite "not set up" blocks sending: with no WhatsApp the
  // server only pretends to send, and the guest would be marked contacted.
  const whatsAppMissing = whatsAppState === "not_configured";
  // The shared app: our number sends only once the Vitana approved this
  // invitation (src/lib/whatsapp-allowance.ts); until then, by hand.
  const [allowanceVersion, setAllowanceVersion] = useState(0);
  const allowance = useWhatsAppAllowance(inv?.id, allowanceVersion);
  const notApproved = !!allowance?.applies && !allowance.approved;
  const byHand = whatsAppMissing || notApproved;
  const blockedMessage = whatsAppMissing ? WHATSAPP_MISSING : notApproved ? WHATSAPP_NOT_APPROVED : null;
  const isDraft = inv?.status !== "PUBLISHED";

  const { filter, setFilter, searchTerm, setSearchTerm, counts, bucketGuests, bucketAllGroups, groupGuests, groupFilter, setGroupFilter } = useMessageBuckets(guests);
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

  const [sendModalGuest, setSendModalGuest] = useState<Guest | null>(null);
  const [showBulkProgress, setShowBulkProgress] = useState(false);
  const [bulkGuests, setBulkGuests] = useState<Guest[]>([]);
  // What the bulk run sends ("Reenviar convite", "Lista de presentes"), so
  // "repetir os que falharam" sends the same thing again.
  const [bulkOptions, setBulkOptions] = useState<BulkSendOptions>({});
  const [markingManual, setMarkingManual] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  // Bumped after queuing resends, so the waiting-replies notice looks again,
  // knowing whether the server started sending them.
  const [replyQueue, setReplyQueue] = useState({ version: 0, sending: false });

  const { sendOne } = useSendMessage();
  const bulkSend = useBulkWhatsAppSend();

  // The invitation's part of every guest link ("ayla/aniversario" on the shared app).
  const eventSlug = inv ? eventPathSegment(inv) : "";

  // What a guest marked as contacted was sent by hand: the same text as their WhatsApp template.
  const resolveMessage = (g: Guest) =>
    inv ? guestMessageText(inv, g, { tables, origin: typeof window !== "undefined" ? window.location.origin : "" }) : "";

  const afterSend = async () => {
    await refreshData();
    await loadLogs();
    setAllowanceVersion((v) => v + 1);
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
    if (byHand) { sendFromOwnWhatsApp(guest); return; }
    setSendModalGuest(guest);
  };

  // Without the app's WhatsApp, "Enviar" opens the owner's own WhatsApp with
  // the guest's message and link ready, and marks the guest as contacted.
  // Opened straight from the tap, so the browser doesn't block it.
  const sendFromOwnWhatsApp = (guest: Guest) => {
    const text = resolveMessage(guest);
    if (!text) { error(`${guest.name} recusou o convite: não há mensagem para lhe enviar.`); return; }
    window.open(whatsAppShareUrl(guest.phone, text), "_blank", "noopener");
    void sendOne(guest, "MANUAL", text).then(async (ok) => {
      if (!ok) return;
      success(`${guest.name} marcado como contactado.`);
      await afterSend();
    });
  };

  const handleSingleSend = async (guest: Guest) => {
    const ok = await sendOne(guest, "WHATSAPP");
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
    if (blockedMessage) { error(blockedMessage); return; }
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

  const startBulkWhatsApp = (eligible: Guest[]) => {
    if (eligible.length === 0) return;
    if (isDraft) { togglePublish(); return; }
    if (blockedMessage) { error(blockedMessage); return; }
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
    setBulkOptions({});
    setShowBulkProgress(true);
    bulkSend.start(toSend);
  };

  // "Reenviar convite": the invitation again, not the reminder, to selected
  // guests who haven't answered, for those who lost or never saw it.
  const eligibleForInviteResend = eligibleForWhatsApp.filter((g) => g.status === "PENDING");
  const canResendInvite = filter === "NUDGE" || filter === "OPENED";
  const handleResendInvite = () => {
    const toSend = eligibleForInviteResend;
    if (toSend.length === 0) return;
    if (isDraft) { togglePublish(); return; }
    if (blockedMessage) { error(blockedMessage); return; }
    const n = toSend.length;
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Send,
      title: n === 1 ? "Reenviar o convite a 1 convidado?" : `Reenviar o convite a ${n} convidados?`,
      description: "Recebem outra vez o convite, com a imagem e os botões para responder, em vez do lembrete. Use-o para quem perdeu ou não viu o primeiro.",
      confirmText: "Reenviar",
      onConfirm: () => {
        setBulkGuests(toSend);
        setBulkOptions({ resendInvite: true });
        setShowBulkProgress(true);
        bulkSend.start(toSend, { resendInvite: true });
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
    if (isDraft) { togglePublish(); return; }
    if (blockedMessage) { error(blockedMessage); return; }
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
        setBulkGuests(toSend);
        setBulkOptions({ registry: true });
        setShowBulkProgress(true);
        bulkSend.start(toSend, { registry: true });
      },
    });
  };

  // "Enviar agora" on the thank-you notice: the post-wedding thank-you to the
  // confirmed guests it hasn't reached yet, without waiting for the automatic one.
  const handleSendThankYou = (toSend: Guest[], leftOut?: string) => {
    if (toSend.length === 0 || !inv) return;
    if (isDraft) { togglePublish(); return; }
    if (blockedMessage) { error(blockedMessage); return; }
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
        setBulkGuests(toSend);
        setBulkOptions({ thankYou: true });
        setShowBulkProgress(true);
        bulkSend.start(toSend, { thankYou: true });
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

  const handleBulkWhatsApp = () => startBulkWhatsApp(eligibleForWhatsApp);

  // "Enviar a todos": everyone in the current list who has a phone, without
  // having to select them first (or page through them).
  const bucketWithPhone = bucketGuests.filter((g) => g.phone);
  const canSendAll = filter !== "ALL" && filter !== "CONFIRMED" && bucketWithPhone.length > 0;
  const sendAllNoun = filter === "NUDGE" ? "lembrete" : filter === "OPENED" ? "mensagem" : "convite";
  const sendAllTemplate = filter === "NUDGE" ? "lembrete" : filter === "OPENED" ? "lembrete, ou convite a quem ainda não o recebeu" : "convite, com a imagem e os botões para responder";
  const handleSendAll = () => {
    if (isDraft) { togglePublish(); return; }
    if (blockedMessage) { error(blockedMessage); return; }
    const n = bucketWithPhone.length;
    setConfirmModal({
      show: true,
      tone: "primary",
      icon: Send,
      title: `Enviar ${n} ${n === 1 ? sendAllNoun : `${sendAllNoun}s`} por WhatsApp?`,
      description: `Cada convidado recebe o modelo aprovado (${sendAllTemplate}) com o seu link pessoal. Pode acompanhar o envio e repetir os que falharem.${bucketGuests.length > n ? ` ${bucketGuests.length - n} sem número de telemóvel ficam de fora.` : ""}`,
      confirmText: "Enviar",
      onConfirm: () => startBulkWhatsApp(bucketWithPhone),
    });
  };

  const handleRetryFailed = () => {
    const failedGuests = bulkGuests.filter((g) => bulkSend.statuses[g.id] === "failed");
    if (failedGuests.length === 0) return;
    bulkSend.start(failedGuests, bulkOptions);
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          .msg-mobile-list-only { display: none; }
          .msg-select-all { display: flex; align-items: center; gap: 0.75rem; min-height: 44px; padding: 0.6rem 1.1rem; border-radius: 1rem; border: 1px solid hsl(var(--border)); font-size: 0.88rem; font-weight: 700; cursor: pointer; }
          .msg-bucket-hint { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.35rem 0.75rem; margin: -0.5rem 0 0; font-size: 0.86rem; line-height: 1.5; color: hsl(var(--fg2)); }
          .msg-bucket-hint strong { color: hsl(var(--fg)); }
          .msg-bucket-hint .guest-bulk-link { display: inline-flex; align-items: center; gap: 0.3rem; text-decoration: none; }
          .msg-notice, .msg-send-all { display: flex; align-items: center; gap: 0.85rem; flex-wrap: wrap; padding: 1rem 1.25rem; border-radius: 1.25rem; font-size: 0.85rem; line-height: 1.5; }
          .registry-card { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem 1.25rem; padding: 1.1rem 1.25rem; border-radius: 1.25rem; border: 1px solid hsl(var(--border)); }
          .msg-notice { border: 1px solid hsl(38 92% 50% / 0.3); background: hsl(38 92% 50% / 0.06); }
          .msg-send-all { border: 1px solid hsl(var(--ok) / 0.25); background: hsl(var(--ok) / 0.05); }
          @media (max-width: 640px) { .msg-notice .btn, .msg-send-all .btn, .registry-card .registry-card-send, .thank-you-send { width: 100%; justify-content: center; } }
          @media (max-width: 768px) {
            .msg-desktop-table-only { display: none !important; }
            .msg-mobile-list-only { display: flex !important; flex-direction: column; gap: 1rem; }
          }
        `,
        }}
      />

      {groups.length > 0 && (
        <GuestGroupFilter guests={bucketAllGroups} groups={groups} groupFilter={groupFilter} setGroupFilter={setGroupFilter} countMode="guests" allLabel="Todos os grupos" />
      )}
      <MessageCategoryPills counts={counts} filter={filter} onFilterChange={setFilter} />
      <MessageBucketHint filter={filter} byHand={byHand} />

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
      {byHand && (
        <div className="glass msg-notice">
          <AlertTriangle size={18} style={{ color: "hsl(38 92% 50%)", flexShrink: 0 }} />
          <p style={{ margin: 0, flex: 1, minWidth: 200 }}>
            {notApproved && !whatsAppMissing && <><strong>O envio pelo WhatsApp da Vitana aguarda aprovação.</strong> Assim que o aprovarmos, os convites, lembretes e agradecimentos podem ir daqui. Até lá: </>}
            <strong>As mensagens vão do seu próprio WhatsApp.</strong> Toque em &quot;Enviar&quot; em cada convidado: abre o WhatsApp com a mensagem e o link pessoal dele já escritos, é só enviar. O convidado fica marcado como contactado.
          </p>
        </div>
      )}

      {canSendAll && !byHand && selectedIds.length === 0 && (
        <div className="glass msg-send-all">
          <p style={{ margin: 0, flex: 1, minWidth: 200, fontSize: "0.9rem" }}>
            {bucketWithPhone.length === 1 ? `1 convidado nesta lista pode receber o ${sendAllNoun} por WhatsApp.` : `${bucketWithPhone.length} convidados nesta lista podem receber o ${sendAllNoun} por WhatsApp.`}
            <span style={{ display: "block", fontSize: "0.78rem", color: "hsl(var(--fg2))", marginTop: "0.15rem" }}>Ou escolha alguns na lista para enviar só a esses.</span>
          </p>
          <button type="button" className="btn btn-primary" style={{ color: "white", background: "hsl(var(--ok-fill))" }} onClick={handleSendAll}>
            <Send size={16} /> Enviar a todos ({bucketWithPhone.length})
          </button>
        </div>
      )}

      {!byHand && allowance?.applies && allowance.limit !== null && (
        <p role="status" style={{ margin: 0, fontSize: "0.85rem", color: allowance.used >= allowance.limit ? "hsl(var(--error))" : "hsl(var(--fg2))" }}>
          WhatsApp aprovado: <strong>{allowance.used} de {allowance.limit}</strong> convidados já receberam mensagens.
          {allowance.used >= allowance.limit ? " Chegou ao limite: os convidados novos só podem receber do seu próprio WhatsApp. Fale connosco para o aumentar." : ""}
        </p>
      )}
      {!byHand && (
        <p style={{ margin: 0, padding: "0.85rem 1.1rem", borderRadius: "1rem", border: "1px solid hsl(210 80% 55% / 0.35)", background: "hsl(210 80% 55% / 0.08)", fontSize: "0.82rem", lineHeight: 1.45 }}>
          ℹ️ O WhatsApp envia os modelos aprovados pela Meta, escolhidos pela situação de cada convidado: o convite (com a imagem e os botões para responder) a quem ainda não o recebeu, o lembrete a quem não respondeu e a informação do dia a quem confirmou. A exportação dá o mesmo texto, para enviar à mão do seu telemóvel.
        </p>
      )}
      {showsRegistryCard(inv) && (
        <RegistryMessageCard
          inv={inv}
          guests={groupGuests}
          groupName={groupFilter === "ALL" ? undefined : groupFilter === UNGROUPED_FILTER ? UNGROUPED_LABEL.toLowerCase() : groups.find((g) => g.id === groupFilter)?.name}
          onSaveStore={saveRegistryStore}
          onSend={handleSendRegistryToPending}
        />
      )}
      <RsvpReplyQueueNotice key={replyQueue.version} invitationId={inv.id} whatsAppState={whatsAppState} sendingStarted={replyQueue.sending} />
      {filter === "NUDGE" && <AutoReminderNotice inv={inv} />}
      {filter === "CONFIRMED" && <AutoThankYouNotice inv={inv} guests={guests} onSend={(pending) => handleSendThankYou(pending)} />}

      <MessageSearchBar
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onExport={handleExport}
        exportDisabled={bucketGuests.length === 0}
        exportLabel={exportLabelText}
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
            <label className="glass msg-select-all">
              <input className="custom-checkbox" type="checkbox" checked={isAllSelected} onChange={toggleAll} />
              <span>{isAllSelected ? "Todos selecionados" : "Selecionar todos"} ({bucketGuests.length})</span>
            </label>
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
        onResendInvite={canResendInvite ? handleResendInvite : undefined}
        resendInviteCount={eligibleForInviteResend.length}
        onSendRegistry={handleSendRegistry}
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

    </div>
  );
}
