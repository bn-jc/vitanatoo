"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Search, UserPlus, Plus } from "lucide-react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import SendMessageModal from "./messages/SendMessageModal";
import GuestStatsGrid from "./GuestStatsGrid";
import GuestBulkBar from "./GuestBulkBar";
import GuestDrawer from "./GuestDrawer";
import GuestGroupFilter from "./GuestGroupFilter";
import { suggestedGroupNames } from "@/lib/guests/groups";
import GuestToolsMenu from "./GuestToolsMenu";
import GuestListControls from "./GuestListControls";
import GuestList, { type GuestRowHandlers } from "./GuestList";
import { NoGuestMatches, NoGuestsYet } from "./GuestListEmptyStates";
import UnpublishedNotice from "./UnpublishedNotice";
import { useToast } from "@/components/ui/Toast";
import Portal from "@/components/ui/Portal";
import { resendInvitation, resendRsvpReply, type Guest } from "@/lib/invitations";
import { countPeople } from "@/lib/guests/headcount";
import { useSendMessage } from "@/hooks/guests/useSendMessage";
import { useOwnWhatsAppSend } from "@/hooks/guests/useOwnWhatsAppSend";
import { useHideWhileReading } from "@/hooks/invite/useHideWhileReading";
import { useInstance } from "@/lib/InstanceContext";
import { isFreeEvent } from "@/lib/plans";
import { useBulkImport } from "@/hooks/guests/useBulkImport";
import { useGuestCrud } from "@/hooks/guests/useGuestCrud";
import { useGuestDrawer } from "@/hooks/guests/useGuestDrawer";
import { useGuestFilters } from "@/hooks/guests/useGuestFilters";
import { useGuestGroups } from "@/hooks/guests/useGuestGroups";
import { useGuestRowActions } from "@/hooks/guests/useGuestRowActions";
import { eventPathSegment } from "@/lib/customer-handle";
import { inviteTextColours } from "@/components/dashboard/settings/inviteTextColours";

// Opened now and then, so not part of what the list waits for.
const BulkImportModal = dynamic(() => import("./BulkImportModal"), { ssr: false });
const GuestGroupsModal = dynamic(() => import("./GuestGroupsModal"), { ssr: false });

/** The Convidados > Lista tab: stats, filters, the guest list and its drawer and modals. */
export default function GuestsSection() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { success, error, info } = useToast();

  const {
    inv,
    guests,
    setGuests,
    tables,
    setTables,
    groups,
    setGroups,
    setConfirmModal,
    statusFilter,
    setStatusFilter,
    groupFilter,
    setGroupFilter,
    refreshData,
    loadLogs,
    loadingLogs,
    sentMessages,
    togglePublish,
  } = useGuestContext();

  // The invitation's part of every guest link ("ayla/aniversario" on the shared app).
  const eventSlug = inv ? eventPathSegment(inv) : "";
  const [sendModalGuest, setSendModalGuest] = useState<Guest | null>(null);
  const { sendOne } = useSendMessage();
  // On the free plan (src/lib/plans.ts) the owner sends from their own WhatsApp.
  const { mode } = useInstance();
  const free = !!inv && isFreeEvent(mode, inv);
  const { sendFromOwnWhatsApp } = useOwnWhatsAppSend({ inv, guests, tables, ask: setConfirmModal, afterSend: async () => { await refreshData(); await loadLogs(); } });
  const [showGroupsModal, setShowGroupsModal] = useState(false);
  const {
    searchTerm,
    setSearchTerm,
    quickFilter,
    setQuickFilter,
    sort,
    setSort,
    selectedIds,
    setSelectedIds,
    filteredGuests,
    visibleGuests,
    hiddenCount,
    showMore,
    isAllVisibleSelected,
    toggleSelect,
    toggleSelectAll,
    selectAllFiltered,
    hasActiveFilters,
  } = useGuestFilters({ guests, statusFilter, groupFilter });
  const {
    importPreview,
    setImportPreview,
    handleExport,
    importing,
    handleBulkUpload,
    handleConfirmImport,
  } = useBulkImport({
    invitationId: id as string,
    eventSlug,
    guests,
    tables,
    groups,
    setGuests,
    setTables,
    setGroups,
    onSuccess: success,
    onError: error,
  });

  const {
    handleAddGuest: submitAddGuest,
    handleUpdateGuest,
    handleSetStatus,
    handleDeleteGuest,
    handleBulkDelete,
    handleBulkStatus,
    handleBulkTable,
    handleBulkGroup,
  } = useGuestCrud({
    invitationId: id as string,
    guests,
    setGuests,
    selectedIds,
    setSelectedIds,
    setConfirmModal,
    onSuccess: success,
    onError: error,
  });

  const { handleCreateGroup, handleRenameGroup, handleDeleteGroup } = useGuestGroups({
    invitationId: id as string,
    guests,
    setGuests,
    setGroups,
    groupFilter,
    setGroupFilter,
    setConfirmModal,
    onSuccess: success,
    onError: error,
  });

  const drawer = useGuestDrawer({
    guests,
    groups,
    groupFilter,
    loadLogs,
    addGuest: submitAddGuest,
    updateGuest: handleUpdateGuest,
    deleteGuest: handleDeleteGuest,
  });

  const { copiedId, copyLink, changeTable } = useGuestRowActions({
    eventSlug,
    tables,
    setGuests,
    onSuccess: success,
    onError: error,
  });

  // Steps aside while the list is scrolled down, so it never covers a card being read.
  const fabRef = useHideWhileReading<HTMLButtonElement>(guests.length > 0 && selectedIds.length === 0);

  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const groupNameOf = (g: Guest) => (g.groupId ? groupNameById.get(g.groupId) : undefined);

  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (filterParam) {
      setStatusFilter(filterParam);
    }
  }, [searchParams, setStatusFilter]);

  // ?edit=<guestId> (editGuest() from another section, e.g. a failed
  // message's "Editar convidado") opens that guest's dialog once the list
  // has loaded, then leaves the address so it doesn't open again.
  const editParam = searchParams.get("edit");
  useEffect(() => {
    if (!editParam) return;
    const guest = guests.find((g) => g.id === editParam);
    if (!guest) return;
    drawer.openEdit(guest);
    router.replace(`/dashboard/${id}/guests`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editParam, guests]);

  // A draft's guest links don't open, so sending one asks to publish first.
  const openSend = (g: Guest) => {
    if (inv?.status !== "PUBLISHED") { togglePublish(); return; }
    if (free) { sendFromOwnWhatsApp(g); return; }
    setSendModalGuest(g);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("ALL");
    setGroupFilter("ALL");
    setQuickFilter("ALL");
  };

  const rowHandlers: GuestRowHandlers = {
    onStatusChange: (g, status) => handleSetStatus(g.id, status),
    onDelete: (g) => handleDeleteGuest(g.id),
    onEdit: drawer.openEdit,
    onTableChange: changeTable,
    onCopyLink: copyLink,
    onSend: openSend,
  };

  const handleSendMessage = async (guest: Guest) => {
    const ok = await sendOne(guest, "WHATSAPP");
    if (ok) success(`Mensagem enviada para ${guest.name}!`);
    // A failed send is recorded too, and shows on the guest.
    await refreshData();
    await loadLogs();
    return ok;
  };

  const handleResendRsvpReply = async () => {
    const guest = drawer.editing;
    if (!guest) return;
    const result = await resendRsvpReply(guest.id);
    if ("error" in result) error(result.error);
    else if (result.outcome === "sent") success(`Confirmação reenviada para ${guest.name}.`);
    else if (result.outcome === "queued") info("O WhatsApp não está ligado agora: a mensagem fica em espera e sai quando ele voltar.");
    else error(`A mensagem não chegou a ${guest.name}. Se tiver os vossos números em Contagem diária, foi-vos enviada para a reencaminharem.`);
    await loadLogs();
  };

  const handleResendInvite = async () => {
    const guest = drawer.editing;
    if (!guest) return;
    const result = await resendInvitation(guest.id);
    if ("error" in result) error(result.error);
    else success(`Convite reenviado para ${guest.name}.`);
    await loadLogs();
  };

  if (!inv) return null;

  // The door list opens on whatever group is being viewed (it can be changed there).
  const printUrl = groupFilter === "ALL"
    ? `/dashboard/${id}/guests/print`
    : `/dashboard/${id}/guests/print?groups=${encodeURIComponent(groupFilter)}`;

  const toolsMenu = (
    <GuestToolsMenu
      hasGuests={guests.length > 0}
      onImport={handleBulkUpload}
      onExport={handleExport}
      onPrintDoorList={() => window.open(printUrl, "_blank")}
    />
  );

  return (
    <>
      {guests.length > 0 && <GuestStatsGrid
        guests={guests}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
      />}

      {(guests.length > 0 || groups.length > 0) && <GuestGroupFilter
        guests={guests}
        groups={groups}
        suggestedNames={suggestedGroupNames(inv)}
        groupFilter={groupFilter}
        setGroupFilter={setGroupFilter}
        onManageGroups={() => setShowGroupsModal(true)}
      />}

      <div className="anim-up">
        <style dangerouslySetInnerHTML={{
          __html: `
          @media (max-width: 992px) {
            .modal-composer-grid {
              grid-template-columns: 1fr !important;
              gap: 1.5rem !important;
            }
            .desktop-preview-only {
              display: none !important;
            }
          }
          @media (max-width: 768px) {
            .bulk-btn-text {
              display: none !important;
            }
            .bulk-bar-container {
              padding: 0.5rem 1rem !important;
              gap: 0.75rem !important;
            }
            .bulk-bar-actions {
              gap: 0.45rem !important;
            }
            .guests-buttons-row .btn {
              flex: 1 !important;
              justify-content: center !important;
              font-size: 0.82rem !important;
              padding: 0.6rem 0.5rem !important;
            }
          }
        `}} />
        <>
            {guests.length > 0 && inv.status !== "PUBLISHED" && <UnpublishedNotice onPublish={togglePublish} />}

            {guests.length > 0 && <div className="guests-actions-row">
              <div className="input-wrap guests-search-container">
                <Search className="input-icon" size={17} />
                <input type="text" aria-label="Procurar convidados" placeholder="Procurar convidados..." className="input" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div className="guests-buttons-row">
                {toolsMenu}
                <button type="button" className="btn btn-primary hide-mobile" style={{ color: "white" }} onClick={drawer.openCreate}>
                  <UserPlus size={18} /> Adicionar Convidado
                </button>
              </div>
            </div>}

            {guests.length > 0 && (
              <GuestListControls
                quickFilter={quickFilter}
                onQuickFilterChange={setQuickFilter}
                sort={sort}
                onSortChange={setSort}
                tables={tables}
                shown={filteredGuests.length}
                total={guests.length}
                shownPeople={countPeople(filteredGuests).total}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={clearFilters}
              />
            )}

            {guests.length === 0 ? (
              <NoGuestsYet onAdd={drawer.openCreate} tools={toolsMenu} />
            ) : filteredGuests.length === 0 ? (
              <NoGuestMatches searchTerm={searchTerm} onClear={clearFilters} />
            ) : (
              <>
                <GuestList
                  visibleGuests={visibleGuests}
                  filteredCount={filteredGuests.length}
                  hiddenCount={hiddenCount}
                  onShowMore={showMore}
                  eventSlug={eventSlug}
                  tables={tables}
                  groupNameOf={groupNameOf}
                  selectedIds={selectedIds}
                  isAllVisibleSelected={isAllVisibleSelected}
                  onToggleSelectAll={toggleSelectAll}
                  onToggleSelect={toggleSelect}
                  copiedId={copiedId}
                  handlers={rowHandlers}
                />

                <GuestBulkBar
                  selectedCount={selectedIds.length}
                  filteredCount={filteredGuests.length}
                  onSelectAllFiltered={selectAllFiltered}
                  tables={tables}
                  onAssignTable={handleBulkTable}
                  groups={groups}
                  onAssignGroup={handleBulkGroup}
                  onConfirmStatus={handleBulkStatus}
                  onDelete={handleBulkDelete}
                  onClear={() => setSelectedIds([])}
                />
              </>
            )}
        </>

        <GuestDrawer
          key={drawer.drawerGuest === "new" ? "new" : drawer.drawerGuest?.id ?? "closed"}
          show={drawer.drawerGuest !== null}
          guest={drawer.editing}
          guestForm={drawer.guestForm}
          setGuestForm={drawer.setGuestForm}
          eventSlug={eventSlug}
          textColours={inviteTextColours(inv)}
          tables={tables}
          groups={groups}
          suggestedNames={suggestedGroupNames(inv)}
          onManageGroups={() => setShowGroupsModal(true)}
          saving={drawer.saving}
          onSubmit={drawer.submit}
          duplicateWarning={drawer.duplicateWarning}
          onClose={drawer.close}
          onDelete={drawer.deleteCurrent}
          onCopyLink={() => { if (drawer.editing) copyLink(drawer.editing); }}
          linkCopied={!!drawer.editing && copiedId === drawer.editing.id}
          onSendMessage={() => {
            if (drawer.editing) openSend(drawer.editing);
          }}
          onResendRsvpReply={free ? undefined : handleResendRsvpReply}
          onResendInvite={free ? undefined : handleResendInvite}
          sentMessages={sentMessages}
          loadingHistory={loadingLogs}
        />

        {showGroupsModal && <GuestGroupsModal
          show={showGroupsModal}
          groups={groups}
          suggestedNames={suggestedGroupNames(inv)}
          guests={guests}
          onCreate={handleCreateGroup}
          onRename={handleRenameGroup}
          onDelete={handleDeleteGroup}
          onClose={() => setShowGroupsModal(false)}
        />}

        {importPreview && <BulkImportModal
          importPreview={importPreview}
          importing={importing}
          onConfirm={handleConfirmImport}
          onCancel={() => setImportPreview(null)}
        />}

        {sendModalGuest && (
          <SendMessageModal
            guest={sendModalGuest}
            onClose={() => setSendModalGuest(null)}
            onSend={handleSendMessage}
            onEditGuest={() => { drawer.openEdit(sendModalGuest); setSendModalGuest(null); }}
          />
        )}

        {/* Mobile FAB — Add Guest (out of the way while the bulk bar is up) */}
        <Portal>
          {guests.length > 0 && selectedIds.length === 0 && <button
            ref={fabRef}
            onClick={drawer.openCreate}
            className="fab"
            aria-label="Adicionar Convidado"
            style={{ color: "white" }}
          >
            <Plus size={24} />
          </button>}
        </Portal>
      </div>
    </>
  );
}
