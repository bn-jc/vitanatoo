"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users, Search, Download, Upload, UserPlus, Eye, Check, Copy, Trash2, X, Loader2, Calendar, Phone, User, ExternalLink, Plus,
  Heart, ArrowLeft, Layout as LayoutIcon, MessageSquare, Clock
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useGuestContext, type ActiveSection } from "./layout";
import TablesSection from "@/components/dashboard/guests/TablesSection";
import LogsSection from "@/components/dashboard/guests/LogsSection";
import BroadcastSection from "@/components/dashboard/guests/BroadcastSection";
import GuestStatsGrid from "@/components/dashboard/guests/GuestStatsGrid";
import GuestBulkBar from "@/components/dashboard/guests/GuestBulkBar";
import GuestFormModal from "@/components/dashboard/guests/GuestFormModal";
import BulkImportModal from "@/components/dashboard/guests/BulkImportModal";
import GuestTableRow from "@/components/dashboard/guests/GuestTableRow";
import GuestMobileCard from "@/components/dashboard/guests/GuestMobileCard";
import { useToast } from "@/components/ui/Toast";
import * as XLSX from "xlsx";
import { saveGuest, deleteGuest, saveTable, logWhatsAppShare, getMessagePreview, openWhatsAppShare, type Guest } from "@/lib/invitations";
import Portal from "@/components/ui/Portal";
import { generateSlugPath } from "@/lib/slug";
import { validateMZPhoneClient } from "@/lib/guests/phoneValidation";



export default function GuestListPage() {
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
    broadcast: "Broadcast",
    logs: "Histórico",
  };

  const navItems: { key: ActiveSection; label: string; icon: React.ReactNode }[] = [
    { key: "guests", label: "Convidados", icon: <Users size={20} /> },
    { key: "tables", label: "Mesas", icon: <LayoutIcon size={20} /> },
    { key: "broadcast", label: "Enviar", icon: <MessageSquare size={20} /> },
    { key: "logs", label: "Histórico", icon: <Clock size={20} /> },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", paddingBottom: "5rem" }}>
      <div className="mesh-bg" />

      {/* Compact Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Voltar</span>
            </Link>
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2, var(--s))))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Heart fill="white" color="white" size={12} />
              </div>
              <span style={{ fontFamily: "var(--serif)", fontWeight: 700, fontSize: "0.95rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "140px" }}>
                {inv.brideName} & {inv.groomName}
              </span>
            </div>
          </div>

          <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.05rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
            {sectionTitles[activeSection]}
          </h2>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <ThemeToggle />
            <button
              type="button"
              className="btn btn-ghost" style={{ padding: "0.4rem 0.75rem", fontSize: "0.8rem" }}
              onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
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
        <div className="anim-up">
          {activeSection === "guests" && <GuestsContent />}
          {activeSection === "tables" && <TablesSection />}
          {activeSection === "broadcast" && <BroadcastSection />}
          {activeSection === "logs" && <LogsSection />}
        </div>
      </main>

      {/* Bottom Navigation */}
      <Portal>
        <nav style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 200,
          background: "hsl(var(--card) / 0.85)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderTop: "1px solid hsl(var(--border) / 0.5)",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          boxShadow: "0 -4px 30px hsl(var(--fg) / 0.05)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-around", alignItems: "center", maxWidth: 500, margin: "0 auto", padding: "0.35rem 0" }}>
            {navItems.map(item => {
              const isActive = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => setActiveSection(item.key)}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "0.15rem",
                    padding: "0.35rem 0.75rem",
                    border: "none",
                    background: isActive ? "hsl(var(--p) / 0.1)" : "transparent",
                    color: isActive ? "hsl(var(--p))" : "hsl(var(--fg2) / 0.6)",
                    borderRadius: "12px",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    fontFamily: "var(--font)",
                    position: "relative",
                    minWidth: 60,
                  }}
                >
                  <div style={{
                    transition: "transform 0.2s ease",
                    transform: isActive ? "scale(1.1)" : "scale(1)",
                  }}>
                    {item.icon}
                  </div>
                  <span style={{
                    fontSize: "0.65rem",
                    fontWeight: isActive ? 700 : 500,
                    letterSpacing: "0.01em",
                  }}>
                    {item.label}
                  </span>
                  {isActive && (
                    <div style={{
                      position: "absolute",
                      top: -1,
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: 20,
                      height: 3,
                      borderRadius: 999,
                      background: "hsl(var(--p))",
                    }} />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </Portal>
    </div>
  );
}

/* ─── Guests Section (inline) ──────────────────────────────────────────────── */
function GuestsContent() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { success, error } = useToast();

  const {
    inv,
    guests,
    setGuests,
    tables,
    setTables,
    sharedGuestIds,
    setConfirmModal,
    statusFilter,
    setStatusFilter,
    filterLoading,
    setFilterLoading,
    markAsShared,
    loadLogs,
    waTemplate,
  } = useGuestContext();

  const [searchTerm, setSearchTerm] = useState("");
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [guestForm, setGuestForm] = useState({ name: "", phone: "", count: 1, tableId: "", message: "" });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<{
    show: boolean;
    guests: any[];
    fileName: string;
    errors: string[];
    warnings: string[];
  } | null>(null);
  const [importing, setImporting] = useState(false);

  // Clear selections when filters/search changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds([]);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (filterParam) {
      setStatusFilter(filterParam);
    }
  }, [searchParams, setStatusFilter]);

  // handleOpenCreate opens the new guest form modal
  const handleOpenCreate = () => {
    setGuestForm({ name: "", phone: "", count: 1, tableId: "", message: "" });
    setShowGuestForm(true);
  };

  // handleOpenEdit navigates directly to the standalone edit page
  const handleOpenEdit = (guest: Guest) => {
    router.push(`/dashboard/${id}/guests/${guest.id}`);
  };

  const handleCloseModal = () => {
    setShowGuestForm(false);
    setGuestForm({ name: "", phone: "", count: 1, tableId: "", message: "" });
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim()) return;

    // Client-side limit validation
    const currentTotal = guests.reduce((sum, g) => sum + g.count, 0);
    const guestLimit = inv?.tier === "tier1" ? 100 : inv?.tier === "tier2" ? 250 : Infinity;
    const requestedCount = Number(guestForm.count) || 1;

    if (currentTotal + requestedCount > guestLimit) {
      const tierName = inv?.tier === "tier1" ? "Básico" : "Standard";
      setConfirmModal({
        show: true,
        title: "Limite de Convidados Atingido 💳",
        description: `O seu plano ${tierName} tem um limite de ${guestLimit} convidados. Tem atualmente ${currentTotal} adicionados, e tentar adicionar mais ${requestedCount} excede este limite. Gostaria de fazer o upgrade do seu plano para adicionar mais convidados?`,
        confirmText: "Fazer Upgrade",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }

    const newGuest: any = {
      invitationId: id as string,
      name: guestForm.name,
      phone: guestForm.phone,
      count: guestForm.count,
      status: "PENDING",
      tableId: guestForm.tableId || undefined,
      message: guestForm.message || undefined
    };

    try {
      const saved = await saveGuest(newGuest);
      if (saved) {
        setGuests(prev => [...prev, saved]);
        setGuestForm({ name: "", phone: "", count: 1, tableId: "", message: "" });
        setShowGuestForm(false);
        success("Convidado adicionado!");
      }
    } catch (err: any) {
      error(err.message || "Erro ao adicionar convidado.");
    }
  };

  const handleToggleStatus = async (gId: string) => {
    if (!inv?.isPaid) {
      setConfirmModal({
        show: true,
        title: "Ativação Necessária 💳",
        description: "Este convite encontra-se com o pagamento pendente. Por favor, ative o seu convite para poder alterar o status de presença (RSVP) dos convidados.",
        confirmText: "Efetuar Pagamento",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }
    const g = guests.find(x => x.id === gId);
    if (!g) return;
    let newStatus: 'PENDING' | 'CONFIRMED' | 'DECLINED' = 'PENDING';
    if (g.status === 'PENDING') newStatus = 'CONFIRMED';
    else if (g.status === 'CONFIRMED') newStatus = 'DECLINED';
    else if (g.status === 'DECLINED') newStatus = 'PENDING';

    const updated = await saveGuest({ ...g, status: newStatus });
    if (updated) {
      setGuests(prev => prev.map(x => x.id === gId ? updated : x));
      success("Status do convidado atualizado!");
    }
  };

  const handleDeleteGuest = (gId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(gId);
        if (ok) {
          setGuests(prev => prev.filter(g => g.id !== gId));
          success("Convidado removido.");
        }
      }
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      show: true,
      title: "Remover Selecionados",
      description: `Tem a certeza que deseja remover os ${selectedIds.length} convidados selecionados permanentemente?`,
      onConfirm: async () => {
        for (const gid of selectedIds) {
          await deleteGuest(gid);
        }
        setGuests(prev => prev.filter(g => !selectedIds.includes(g.id)));
        setSelectedIds([]);
        success("Convidados removidos.");
      }
    });
  };

  const handleBulkStatus = async (status: 'CONFIRMED' | 'PENDING') => {
    if (!inv?.isPaid) {
      setConfirmModal({
        show: true,
        title: "Ativação Necessária 💳",
        description: "Este convite encontra-se com o pagamento pendente. Por favor, ative o seu convite para poder alterar o status de presença (RSVP) dos convidados.",
        confirmText: "Efetuar Pagamento",
        onConfirm: () => {
          router.push(`/dashboard/${id}/upgrade`);
        }
      });
      return;
    }
    if (selectedIds.length === 0) return;
    const updatedGuests: any[] = [];
    for (const gid of selectedIds) {
      const g = guests.find(x => x.id === gid);
      if (g) {
        const updated = await saveGuest({ ...g, status });
        if (updated) updatedGuests.push(updated);
      }
    }
    setGuests(prev => prev.map(g => {
      const found = updatedGuests.find(ug => ug.id === g.id);
      return found || g;
    }));
    setSelectedIds([]);
    success("Status atualizado!");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (isAllFilteredSelected) {
      const filteredIds = filteredGuests.map(g => g.id);
      setSelectedIds(prev => prev.filter(id => !filteredIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const next = [...prev];
        filteredGuests.forEach(g => {
          if (!next.includes(g.id)) next.push(g.id);
        });
        return next;
      });
    }
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) {
          error("Ficheiro inválido ou sem folhas de cálculo.");
          return;
        }

        const rows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
        if (rows.length === 0) {
          error("O ficheiro está vazio.");
          return;
        }

        const firstCell = rows[0] && rows[0][0] ? String(rows[0][0]).toLowerCase() : "";
        const startIndex = firstCell.includes("nome") ? 1 : 0;

        const parsedGuests: any[] = [];
        const errors: string[] = [];
        const warnings: string[] = [];
        let importTotalCount = 0;

        for (let i = startIndex; i < rows.length; i++) {
          const row = rows[i] || [];
          if (row.length === 0) continue;

          const name = row[0] ? String(row[0]).trim() : "";
          const phone = row[1] ? String(row[1]).trim() : "";
          const countStr = row[2] ? String(row[2]).trim() : "";
          const tableName = row[3] ? String(row[3]).trim() : "";
          const message = row[4] ? String(row[4]).trim() : "";

          // Skip completely empty lines
          if (!name && !phone && !countStr && !tableName && !message) {
            continue;
          }

          const lineNum = i + 1;

          if (!name) {
            errors.push(`Linha ${lineNum}: O nome do convidado é obrigatório.`);
            continue;
          }

          if (name.length < 2 || name.length > 100) {
            errors.push(`Linha ${lineNum} (${name}): O nome deve ter entre 2 e 100 caracteres.`);
          }

          const count = parseInt(countStr) || 1;
          if (isNaN(count) || count < 1 || count > 30) {
            errors.push(`Linha ${lineNum} (${name}): A quantidade de pessoas "${countStr}" é inválida (deve ser entre 1 e 30).`);
          } else {
            importTotalCount += count;
          }

          if (phone) {
            const phoneErr = validateMZPhoneClient(phone);
            if (phoneErr) {
              errors.push(`Linha ${lineNum} (${name}): ${phoneErr}`);
            }
          }

          parsedGuests.push({
            name,
            phone,
            count,
            tableName,
            message
          });
        }

        if (parsedGuests.length === 0 && errors.length === 0) {
          error("Nenhum convidado válido encontrado no ficheiro.");
          return;
        }

        // Limit validation warnings
        const currentTotal = guests.reduce((sum, g) => sum + g.count, 0);
        const guestLimit = inv?.tier === "tier1" ? 100 : inv?.tier === "tier2" ? 250 : Infinity;
        if (currentTotal + importTotalCount > guestLimit) {
          const tierName = inv?.tier === "tier1" ? "Básico" : "Standard";
          errors.push(`Limite do Plano Excedido: O seu plano ${tierName} tem um limite de ${guestLimit} convidados. Tem atualmente ${currentTotal} adicionados. Esta lista adiciona mais ${importTotalCount} convidados, o que excederia o limite.`);
        }

        setImportPreview({
          show: true,
          guests: parsedGuests,
          fileName: file.name,
          errors,
          warnings
        });

      } catch (err) {
        console.error("Error parsing bulk upload:", err);
        error("Erro ao processar o ficheiro. Certifique-se de que é um formato válido (.csv, .xls ou .xlsx).");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmImport = async () => {
    if (!importPreview || importPreview.guests.length === 0) return;
    setImporting(true);

    try {
      const res = await fetch(`/api/guests/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId: id,
          guests: importPreview.guests
        })
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Erro de rede (status ${res.status})`);
      }

      const { finalGuests, updatedTables } = await res.json();

      if (updatedTables) {
        setTables(updatedTables);
      }
      if (finalGuests) {
        setGuests(prev => [...prev, ...finalGuests]);
        success(`${finalGuests.length} convidados importados com sucesso!`);
      }
      setImportPreview(null);
    } catch (err: any) {
      error(err.message || "Erro ao importar convidados.");
    } finally {
      setImporting(false);
    }
  };

  const downloadCSVTemplate = () => {
    const csv = "Nome,Telefone,Pessoas,Mesa,Mensagem\nJoão Silva,841234567,2,Mesa 1,Estamos muito felizes por partilhar este momento convosco!\nMaria Oliveira,,1,Mesa 2,";
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'template_convidados.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filteredGuests = guests
    .filter(g => {
      if (statusFilter === "CONFIRMED") return g.status === "CONFIRMED";
      if (statusFilter === "PENDING") return g.status === "PENDING";
      if (statusFilter === "DECLINED") return g.status === "DECLINED";
      return true;
    })
    .filter(g =>
      g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.phone?.includes(searchTerm)
    );

  const isAllFilteredSelected = filteredGuests.length > 0 && filteredGuests.every(g => selectedIds.includes(g.id));

  const testGuest = guests.length > 0 ? [...guests].sort((a, b) => {
    const t1 = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const t2 = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return t1 - t2;
  })[0] : null;
  const testGuestId = testGuest?.id;

  const handleWhatsAppShare = (g: Guest) => {
    const message = getMessagePreview(waTemplate, g.name, id, g.id, window.location.origin);
    openWhatsAppShare({ phone: g.phone || "", message });
    markAsShared(g.id);

    logWhatsAppShare(g.id, message)
      .then(() => {
        loadLogs();
      })
      .catch(err => console.error("Error logging whatsapp share", err));
  };

  if (!inv) return null;

  return (
    <>
      <GuestStatsGrid
        guests={guests}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        setFilterLoading={setFilterLoading}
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
            {(!inv.isPaid || inv.status !== "PUBLISHED") && (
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
                      {!inv.isPaid ? "Ativação Necessária" : "Publicação Necessária"}
                    </h5>
                    <p style={{ margin: 0, fontSize: "0.82rem", color: "hsl(var(--fg2))", lineHeight: 1.4 }}>
                      {!inv.isPaid 
                        ? "Faça o pagamento para poder enviar os convites individuais aos convidados."
                        : "Altere o estado do convite para Publicado para poder enviar os convites individuais aos convidados."
                      }
                    </p>
                  </div>
                </div>
                {!inv.isPaid && (
                  <Link 
                    href={`/dashboard/${id}/upgrade`}
                    className="btn btn-primary"
                    style={{ color: "white", padding: "0.55rem 1rem", fontSize: "0.82rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}
                  >
                    💳 Efetuar Pagamento
                  </Link>
                )}
              </div>
            )}

            <div className="guests-actions-row">
              <div className="input-wrap guests-search-container">
                <Search className="input-icon" size={17} />
                <input type="text" placeholder="Procurar convidados..." className="input" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div className="guests-buttons-row">
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} onClick={downloadCSVTemplate}>
                  <Download size={16} /> Template CSV
                </button>
                <div className="bulk-upload-wrapper" style={{ position: "relative" }}>
                  <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }}>
                    <Upload size={16} /> Bulk Upload (Excel/CSV)
                  </button>
                  <input type="file" accept=".csv, .xls, .xlsx" onChange={handleBulkUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} title="Carregar ficheiro CSV ou Excel" />
                </div>
                <button type="button" className="btn btn-ghost hide-mobile" style={{ fontSize: "0.85rem" }} onClick={() => {
                  setGuestForm({ name: "", phone: "", count: 4, tableId: "", message: "" });
                  setShowGuestForm(true);
                }}>
                  <Users size={16} /> Adicionar Grupo/Família
                </button>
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
                  {!inv.isPaid ? (
                    <span>
                      Adicione o seu primeiro convidado. O link personalizado dele ficará ativo como <strong>Convite de Teste (Teste de Fluxo)</strong>, permitindo-lhe experimentar o RSVP, mural e lista de presentes gratuitamente antes de ativar o convite!
                    </span>
                  ) : (
                    <span>
                      Adicione os seus convidados para poder partilhar os links personalizados, gerir a mesa de cada um e acompanhar as confirmações.
                    </span>
                  )}
                </p>
                <button type="button" className="btn btn-primary" style={{ color: "white", padding: "0.75rem 2rem", marginTop: "0.5rem" }} onClick={handleOpenCreate}>
                  <UserPlus size={18} /> Adicionar Primeiro Convidado
                </button>
              </div>
            ) : (
              <>
                <div className="glass glass-table-container desktop-table-only" style={{ overflowX: "auto", borderRadius: "1.5rem" }}>
                  <table className="data-table" style={{ width: "100%", minWidth: "1000px", borderCollapse: "collapse", textAlign: "left" }}>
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
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Nome</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Contacto</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Pessoas</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Mesa</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Status</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Visualizações</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Convite Individual</th>
                        <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))", textAlign: "right" }}>Acções</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredGuests.map(g => (
                        <GuestTableRow
                          key={g.id}
                          g={g}
                          invitationId={id as string}
                          isPaid={!!inv.isPaid}
                          testGuestId={testGuestId}
                          tables={tables}
                          isSelected={selectedIds.includes(g.id)}
                          isCopied={copiedId === g.id}
                          isShared={sharedGuestIds.includes(g.id)}
                          onSelectToggle={() => toggleSelect(g.id)}
                          onStatusToggle={() => handleToggleStatus(g.id)}
                          onDelete={() => handleDeleteGuest(g.id)}
                          onEdit={() => handleOpenEdit(g)}
                          onTableChange={async (tableId) => {
                            const updated = await saveGuest({ ...g, tableId: tableId || undefined });
                            if (updated) {
                              setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
                            }
                          }}
                          onCopyLink={() => {
                            const path = generateSlugPath(id as string, g.id);
                            const url = `${window.location.origin}${path}`;
                            navigator.clipboard.writeText(url);
                            setCopiedId(g.id);
                            setTimeout(() => setCopiedId(null), 2000);
                            success("Link copiado!");
                          }}
                          onWhatsAppShare={() => handleWhatsAppShare(g)}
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
                      g={g}
                      invitationId={id as string}
                      isPaid={!!inv.isPaid}
                      testGuestId={testGuestId}
                      tables={tables}
                      isSelected={selectedIds.includes(g.id)}
                      isCopied={copiedId === g.id}
                      onSelectToggle={() => toggleSelect(g.id)}
                      onStatusToggle={() => handleToggleStatus(g.id)}
                      onDelete={() => handleDeleteGuest(g.id)}
                      onEdit={() => handleOpenEdit(g)}
                      onTableChange={async (tableId) => {
                        const updated = await saveGuest({ ...g, tableId: tableId || undefined });
                        if (updated) {
                          setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
                        }
                      }}
                      onCopyLink={() => {
                        const path = generateSlugPath(id as string, g.id);
                        const url = `${window.location.origin}${path}`;
                        navigator.clipboard.writeText(url);
                        setCopiedId(g.id);
                        setTimeout(() => setCopiedId(null), 2000);
                        success("Link copiado!");
                      }}
                      onWhatsAppShare={() => handleWhatsAppShare(g)}
                    />
                  ))}
                </div>

                <GuestBulkBar
                  selectedCount={selectedIds.length}
                  onConfirmStatus={handleBulkStatus}
                  onDelete={handleBulkDelete}
                  onClear={() => setSelectedIds([])}
                />
              </>
            )}
          </>
        )}

        <GuestFormModal
          show={showGuestForm}
          guestForm={guestForm}
          setGuestForm={setGuestForm}
          tables={tables}
          onSubmit={handleAddGuest}
          onClose={handleCloseModal}
        />

        <BulkImportModal
          importPreview={importPreview}
          importing={importing}
          onConfirm={handleConfirmImport}
          onCancel={() => setImportPreview(null)}
        />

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
