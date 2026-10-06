"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React, { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users, Search, Download, Upload, UserPlus, Loader2, ExternalLink, Plus,
  Heart, ArrowLeft, Layout as LayoutIcon, MessageSquare, Clock, Printer
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useGuestContext, type ActiveSection } from "./GuestContext";
import TablesSection from "@/components/dashboard/guests/TablesSection";
import LogsSection from "@/components/dashboard/guests/LogsSection";
import MessagesSection from "@/components/dashboard/guests/messages/MessagesSection";
import SendMessageModal from "@/components/dashboard/guests/messages/SendMessageModal";
import GuestStatsGrid from "@/components/dashboard/guests/GuestStatsGrid";
import GuestBulkBar from "@/components/dashboard/guests/GuestBulkBar";
import GuestDrawer from "@/components/dashboard/guests/GuestDrawer";
import BulkImportModal from "@/components/dashboard/guests/BulkImportModal";
import GuestGroupFilter from "@/components/dashboard/guests/GuestGroupFilter";
import GuestGroupsModal from "@/components/dashboard/guests/GuestGroupsModal";
import GuestTableRow from "@/components/dashboard/guests/GuestTableRow";
import GuestMobileCard from "@/components/dashboard/guests/GuestMobileCard";
import { useToast } from "@/components/ui/Toast";
import { saveGuest, type Guest } from "@/lib/invitations";
import { formatCoupleNames } from "@/lib/couple-names";
import { useSendMessage } from "@/hooks/guests/useSendMessage";
import Portal from "@/components/ui/Portal";
import { useBulkImport } from "@/hooks/guests/useBulkImport";
import { useGuestCrud, type GuestFormValues } from "@/hooks/guests/useGuestCrud";
import { useGuestFilters } from "@/hooks/guests/useGuestFilters";
import { useGuestGroups } from "@/hooks/guests/useGuestGroups";



export default function GuestListPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const {
    inv,
    togglePublish,
    activeSection,
    setActiveSection,
  } = useGuestContext();

  if (!inv) return null;

  const sectionTitles: Record<ActiveSection, string> = {
    guests: "Convidados",
    tables: "Mesas",
    broadcast: "Mensagens",
    logs: "Histórico",
  };

  const navItems: { key: ActiveSection; label: string; icon: React.ReactNode }[] = [
    { key: "guests", label: "Convidados", icon: <Users size={20} /> },
    { key: "tables", label: "Mesas", icon: <LayoutIcon size={20} /> },
    { key: "broadcast", label: "Mensagens", icon: <MessageSquare size={20} /> },
    { key: "logs", label: "Histórico", icon: <Clock size={20} /> },
  ];

  // Kept in sync with the URL so switching tabs is deep-linkable and works
  // with the browser back/forward buttons.
  const handleSectionChange = (key: ActiveSection) => {
    setActiveSection(key);
    router.replace(`/dashboard/${id}/guests?section=${key}`, { scroll: false });
  };

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", paddingBottom: "5rem" }}>
      <div className="mesh-bg" />

      {/* Compact Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          {/* minWidth: 0 down this side lets the couple's names shrink into
              their ellipsis on narrow screens instead of pushing the action
              buttons past the viewport. */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Voltar</span>
            </Link>
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", minWidth: 0 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2, var(--s))))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Heart fill="white" color="white" size={12} />
              </div>
              <span className="hide-mobile" style={{ fontFamily: "var(--serif)", fontWeight: 700, fontSize: "0.95rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "140px" }}>
                {formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}
              </span>
            </div>
          </div>

          <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
            {sectionTitles[activeSection]}
          </h2>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexShrink: 0 }}>
            <ThemeToggle />
            <button
              type="button"
              className="btn btn-ghost" style={{ padding: "0.4rem 0.75rem", fontSize: "0.8rem" }}
              title="Ver convite" aria-label="Ver convite"
              onClick={() => window.open(invitePreviewPath(inv), "_blank")}>
              <ExternalLink size={14} />
            </button>
            <button
              type="button"
              className="btn btn-primary" style={{ padding: "0.4rem 0.85rem", fontSize: "0.8rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
              onClick={togglePublish}>
              {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: 1000 }}>
        <div className="segmented-control hide-mobile">
          {navItems.map(item => {
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSectionChange(item.key)}
                className={`segmented-item${isActive ? " active" : ""}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="anim-up">
          {activeSection === "guests" && <GuestsContent />}
          {activeSection === "tables" && <TablesSection />}
          {activeSection === "broadcast" && <MessagesSection />}
          {activeSection === "logs" && <LogsSection />}
        </div>
      </main>

      {/* Bottom Navigation */}
      <Portal>
        <nav className="bottom-nav">
          {navItems.map(item => {
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                onClick={() => handleSectionChange(item.key)}
                className={`bottom-nav-item${isActive ? " active" : ""}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </Portal>
    </div>
  );
}

const emptyGuestForm: GuestFormValues = { name: "", phone: "", count: 1, childrenCount: 0, tableId: "", groupId: "", message: "", slug: "" };

/* ─── Guests Section (inline) ──────────────────────────────────────────────── */
function GuestsContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { success, error } = useToast();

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
    filterLoading,
    setFilterLoading,
    refreshData,
    loadLogs,
    loadingLogs,
    sentMessages,
    waTemplate,
    nudgeTemplate,
    infoTemplate,
    togglePublish,
  } = useGuestContext();

  // "new" = create mode, a Guest = edit mode, null = closed
  const [drawerGuest, setDrawerGuest] = useState<Guest | "new" | null>(null);
  const [savingGuest, setSavingGuest] = useState(false);
  const [sendModalGuest, setSendModalGuest] = useState<Guest | null>(null);
  const { sendOne } = useSendMessage();
  const [guestForm, setGuestForm] = useState<GuestFormValues>(emptyGuestForm);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showGroupsModal, setShowGroupsModal] = useState(false);
  const {
    searchTerm,
    setSearchTerm,
    selectedIds,
    setSelectedIds,
    filteredGuests,
    isAllFilteredSelected,
    toggleSelect,
    toggleSelectAll,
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
    eventSlug: inv?.slug ?? "",
    guests,
    tables,
    setGuests,
    setTables,
    onSuccess: success,
    onError: error,
  });

  const {
    handleAddGuest: submitAddGuest,
    handleUpdateGuest,
    handleToggleStatus,
    handleDeleteGuest,
    handleBulkDelete,
    handleBulkStatus,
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

  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  const groupNameOf = (g: Guest) => (g.groupId ? groupNameById.get(g.groupId) : undefined);

  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (filterParam) {
      setStatusFilter(filterParam);
    }
  }, [searchParams, setStatusFilter]);

  const handleOpenCreate = () => {
    // While viewing one group, a new guest starts out in that group.
    setGuestForm({ ...emptyGuestForm, groupId: groupNameById.has(groupFilter) ? groupFilter : "" });
    setDrawerGuest("new");
  };

  const handleOpenEdit = (guest: Guest) => {
    setGuestForm({
      name: guest.name,
      phone: guest.phone || "",
      count: guest.count,
      childrenCount: guest.childrenCount || 0,
      tableId: guest.tableId || "",
      groupId: guest.groupId || "",
      message: guest.message || "",
      slug: guest.slug || "",
    });
    setDrawerGuest(guest);
    loadLogs();
  };

  const handleCloseDrawer = () => {
    setDrawerGuest(null);
    setGuestForm(emptyGuestForm);
  };

  const handleSubmitDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim() || !drawerGuest) return;
    setSavingGuest(true);
    try {
      if (drawerGuest === "new") {
        await submitAddGuest(guestForm, handleCloseDrawer);
      } else {
        await handleUpdateGuest(drawerGuest.id, guestForm, handleCloseDrawer);
      }
    } finally {
      setSavingGuest(false);
    }
  };

  const handleDrawerDelete = () => {
    if (drawerGuest && drawerGuest !== "new") handleDeleteGuest(drawerGuest.id, handleCloseDrawer);
  };

  const handleTableChange = async (g: Guest, tableId: string) => {
    try {
      // null, not undefined (which JSON drops), so "Sem mesa" clears it.
      const updated = await saveGuest({ ...g, tableId: tableId || null });
      if (updated) {
        setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
        const table = tables.find(t => t.id === tableId);
        success(table ? `Mesa de ${g.name}: ${table.name}.` : `${g.name} ficou sem mesa.`);
      }
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível mudar a mesa.");
    }
  };

  const handleCopyLink = async (g: Guest) => {
    const url = `${window.location.origin}/${inv?.slug}/${g.slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      error(`Não foi possível copiar automaticamente. O link é: ${url}`);
      return;
    }
    setCopiedId(g.id);
    setTimeout(() => setCopiedId(null), 2000);
    success("Link copiado!");
  };

  const handleSendMessage = async (guest: Guest, channel: "WHATSAPP", message: string) => {
    const ok = await sendOne(guest, channel, message);
    if (ok) {
      success(`Mensagem enviada para ${guest.name}!`);
      await refreshData();
      await loadLogs();
    }
    return ok;
  };

  if (!inv) return null;

  const coupleNames = formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder);
  // The door list opens on whatever group is being viewed (it can be changed there).
  const printUrl = groupFilter === "ALL"
    ? `/dashboard/${id}/guests/print`
    : `/dashboard/${id}/guests/print?groups=${encodeURIComponent(groupFilter)}`;

  return (
    <>
      <GuestStatsGrid
        guests={guests}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        setFilterLoading={setFilterLoading}
      />

      <GuestGroupFilter
        guests={guests}
        groups={groups}
        groupFilter={groupFilter}
        setGroupFilter={setGroupFilter}
        onManageGroups={() => setShowGroupsModal(true)}
      />

      <div className="anim-up">
        <style dangerouslySetInnerHTML={{
          __html: `
          .mobile-list-only {
            display: none;
          }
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
            .desktop-table-only {
              display: none !important;
            }
            .mobile-list-only {
              display: flex !important;
              flex-direction: column;
              gap: 1rem;
            }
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
            .guests-actions-row {
              flex-direction: column !important;
              align-items: stretch !important;
            }
            .guests-search-container {
              max-width: 100% !important;
            }
            .guests-buttons-row {
              flex-wrap: wrap !important;
            }
            .guests-buttons-row .btn {
              flex: 1 !important;
              justify-content: center !important;
              font-size: 0.82rem !important;
              padding: 0.6rem 0.5rem !important;
            }
          }
        `}} />
        {filterLoading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "35vh", gap: "1rem", marginTop: "2rem" }}>
            <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={36} />
            <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontWeight: 500 }}>A filtrar convidados...</p>
          </div>
        ) : (
          <>
            {inv.status !== "PUBLISHED" && (
              <div className="glass" style={{
                background: "linear-gradient(135deg, hsl(var(--p)/0.03), hsl(var(--p)/0.07))",
                border: "1px solid hsl(var(--p)/0.2)",
                borderRadius: "1.25rem",
                padding: "1.25rem",
                marginBottom: "1.5rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1.25rem",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
                flexWrap: "wrap"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", flex: 1, minWidth: "280px" }}>
                  <span style={{ fontSize: "1.3rem" }}>⚠️</span>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                    <h5 style={{ margin: 0, fontWeight: 700, fontSize: "0.9rem", color: "hsl(var(--fg))" }}>
                      Convite por publicar
                    </h5>
                    <p style={{ margin: 0, fontSize: "0.82rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
                      O convite ainda é um rascunho: os convidados só o conseguem abrir depois de o publicar.
                    </p>
                  </div>
                </div>
                <button type="button" className="btn btn-primary" style={{ color: "white", fontSize: "0.85rem" }} onClick={togglePublish}>
                  Publicar agora
                </button>
              </div>
            )}

            <div className="guests-actions-row">
              <div className="input-wrap guests-search-container">
                <Search className="input-icon" size={17} />
                <input type="text" placeholder="Procurar convidados..." className="input" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div className="guests-buttons-row">
                <button type="button" className="btn btn-ghost hide-mobile" style={{ fontSize: "0.85rem" }} onClick={handleExport} title={guests.length > 0 ? "Exportar convidados para Excel (pode editar e reimportar)" : "Descarregar modelo Excel para preencher e importar"}>
                  <Download size={16} /> <span className="bulk-btn-text">Exportar</span>
                </button>
                <button type="button" className="btn btn-ghost hide-mobile" style={{ fontSize: "0.85rem" }} onClick={() => window.open(printUrl, "_blank")} title="Lista para imprimir e usar na porta do evento">
                  <Printer size={16} /> <span className="bulk-btn-text">Lista da Porta</span>
                </button>
                <div className="bulk-upload-wrapper hide-mobile" style={{ position: "relative" }}>
                  <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} title="Importar ficheiro Excel ou CSV">
                    <Upload size={16} /> <span className="bulk-btn-text">Importar</span>
                  </button>
                  <input type="file" accept=".xlsx, .xls, .csv" onChange={handleBulkUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} title="Carregar ficheiro Excel ou CSV" />
                </div>
                <button type="button" className="btn btn-primary hide-mobile" style={{ color: "white" }} onClick={handleOpenCreate}>
                  <UserPlus size={18} /> Adicionar Convidado
                </button>
              </div>
            </div>

            {guests.length === 0 ? (
              <div style={{
                textAlign: "center",
                padding: "5rem 2rem",
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.75rem",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)",
                marginTop: "1rem",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "1.25rem"
              }}>
                <div style={{
                  width: "4.5rem",
                  height: "4.5rem",
                  borderRadius: "50%",
                  background: "hsl(var(--p)/0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "hsl(var(--p))"
                }}>
                  <Users size={32} />
                </div>
                <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.40rem", fontWeight: 700, margin: 0, color: "hsl(var(--fg))" }}>
                  A sua lista de convidados está vazia
                </h3>
                <p style={{ color: "hsl(var(--fg2))", maxWidth: "480px", margin: 0, fontSize: "0.9rem", lineHeight: 1.6 }}>
                  Adicione os seus convidados para poder partilhar os links personalizados, gerir a mesa de cada um e acompanhar as confirmações.
                </p>
                <button type="button" className="btn btn-primary" style={{ color: "white", padding: "0.75rem 2rem", marginTop: "0.5rem", maxWidth: "100%", whiteSpace: "normal" }} onClick={handleOpenCreate}>
                  <UserPlus size={18} /> Adicionar Primeiro Convidado
                </button>
              </div>
            ) : filteredGuests.length === 0 ? (
              <div style={{ textAlign: "center", padding: "3rem 1.5rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", marginTop: "1rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.85rem" }}>
                <Search size={28} style={{ color: "hsl(var(--fg2)/0.6)" }} />
                <p style={{ margin: 0, fontWeight: 700 }}>Nenhum convidado encontrado</p>
                <p style={{ margin: 0, fontSize: "0.88rem", color: "hsl(var(--fg2))" }}>
                  {searchTerm.trim() ? `Nenhum convidado corresponde a "${searchTerm.trim()}"` : "Nenhum convidado corresponde"} com os filtros escolhidos.
                </p>
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} onClick={() => { setSearchTerm(""); setStatusFilter("ALL"); setGroupFilter("ALL"); }}>
                  Limpar pesquisa e filtros
                </button>
              </div>
            ) : (
              <>
                <div className="glass glass-table-container desktop-table-only" style={{ overflowX: "auto", borderRadius: "1.5rem" }}>
                  <table className="data-table" style={{ width: "100%", minWidth: "720px", borderCollapse: "collapse", textAlign: "left" }}>
                    <thead>
                      <tr style={{ background: "hsl(var(--card2))", borderBottom: "1px solid hsl(var(--border))" }}>
                        <th style={{ padding: "1.25rem 1.5rem", width: "50px" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                            <input
                              className="custom-checkbox"
                              type="checkbox"
                              checked={isAllFilteredSelected}
                              onChange={toggleSelectAll}
                              style={{ cursor: "pointer", touchAction: "manipulation" }}
                            />
                          </div>
                        </th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Convidado</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Mesa</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Status</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))", textAlign: "right" }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredGuests.map(g => (
                        <GuestTableRow
                          key={g.id}
                          eventSlug={inv?.slug ?? ""}
                          g={g}
                          tables={tables}
                          groupName={groupNameOf(g)}
                          isSelected={selectedIds.includes(g.id)}
                          isCopied={copiedId === g.id}
                          isShared={g.lastMessageStatus === "SENT"}
                          onSelectToggle={() => toggleSelect(g.id)}
                          onStatusToggle={() => handleToggleStatus(g.id)}
                          onDelete={() => handleDeleteGuest(g.id)}
                          onEdit={() => handleOpenEdit(g)}
                          onTableChange={(tableId) => handleTableChange(g, tableId)}
                          onCopyLink={() => handleCopyLink(g)}
                          onWhatsAppShare={() => setSendModalGuest(g)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Guest List */}
                <div className="mobile-list-only">
                  {filteredGuests.map(g => (
                    <GuestMobileCard
                      key={g.id}
                      eventSlug={inv?.slug ?? ""}
                      g={g}
                      tables={tables}
                      groupName={groupNameOf(g)}
                      isSelected={selectedIds.includes(g.id)}
                      isCopied={copiedId === g.id}
                      onSelectToggle={() => toggleSelect(g.id)}
                      onStatusToggle={() => handleToggleStatus(g.id)}
                      onDelete={() => handleDeleteGuest(g.id)}
                      onEdit={() => handleOpenEdit(g)}
                      onTableChange={(tableId) => handleTableChange(g, tableId)}
                      onCopyLink={() => handleCopyLink(g)}
                      onWhatsAppShare={() => setSendModalGuest(g)}
                    />
                  ))}
                </div>

                <GuestBulkBar
                  selectedCount={selectedIds.length}
                  groups={groups}
                  onAssignGroup={handleBulkGroup}
                  onConfirmStatus={handleBulkStatus}
                  onDelete={handleBulkDelete}
                  onClear={() => setSelectedIds([])}
                />
              </>
            )}
          </>
        )}

        <GuestDrawer
          show={drawerGuest !== null}
          guest={drawerGuest === "new" ? null : drawerGuest}
          guestForm={guestForm}
          setGuestForm={setGuestForm}
          eventSlug={inv?.slug ?? ""}
          tables={tables}
          groups={groups}
          onManageGroups={() => setShowGroupsModal(true)}
          saving={savingGuest}
          onSubmit={handleSubmitDrawer}
          onClose={handleCloseDrawer}
          onDelete={handleDrawerDelete}
          onSendMessage={() => {
            if (drawerGuest && drawerGuest !== "new") setSendModalGuest(drawerGuest);
          }}
          sentMessages={sentMessages}
          loadingHistory={loadingLogs}
        />

        <GuestGroupsModal
          show={showGroupsModal}
          groups={groups}
          guests={guests}
          onCreate={handleCreateGroup}
          onRename={handleRenameGroup}
          onDelete={handleDeleteGroup}
          onClose={() => setShowGroupsModal(false)}
        />

        <BulkImportModal
          importPreview={importPreview}
          importing={importing}
          onConfirm={handleConfirmImport}
          onCancel={() => setImportPreview(null)}
        />

        {sendModalGuest && (
          <SendMessageModal
            guest={sendModalGuest}
            eventSlug={inv?.slug ?? ""}
            templates={{ waTemplate, nudgeTemplate, infoTemplate }}
            coupleNames={coupleNames}
            onClose={() => setSendModalGuest(null)}
            onSend={handleSendMessage}
          />
        )}

        {/* Mobile FAB — Add Guest */}
        <Portal>
          <button
            onClick={handleOpenCreate}
            className="fab"
            aria-label="Adicionar Convidado"
            style={{ color: "white" }}
          >
            <Plus size={24} />
          </button>
        </Portal>
      </div>
    </>
  );
}
