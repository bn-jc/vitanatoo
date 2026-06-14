"use client";
import React, { useEffect, useState, useRef } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users, Search, Download, Upload, UserPlus, Eye, Check, Copy, Trash2, X, Loader2, Calendar, Phone, MessageSquare, User, ExternalLink, Send
} from "lucide-react";
import { useGuestContext } from "./layout";
import { useToast } from "@/components/ui/Toast";
import * as XLSX from "xlsx";
import { saveGuest, deleteGuest, saveTable, logWhatsAppShare, getMessagePreview, openWhatsAppShare, openSMSShare, logSentMessage, type Guest } from "@/lib/invitations";
import { generateSlugPath } from "@/lib/slug";
import Toggle from "@/components/ui/Toggle";

const getStatusConfig = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmado",
        color: "hsl(145 60% 50%)",
        border: "1px solid hsl(145 60% 50% / 0.2)",
        bg: "hsl(145 60% 50% / 0.06)",
        shadow: "rgba(34, 197, 94, 0.05)",
      };
    case "DECLINED":
      return {
        label: "Recusado",
        color: "hsl(350 70% 50%)",
        border: "1px solid hsl(350 70% 50% / 0.2)",
        bg: "hsl(350 70% 50% / 0.06)",
        shadow: "rgba(239, 68, 68, 0.05)",
      };
    default:
      return {
        label: "Pendente",
        color: "hsl(var(--p))",
        border: "1px solid hsl(var(--p) / 0.2)",
        bg: "hsl(var(--p) / 0.06)",
        shadow: "rgba(139, 92, 246, 0.05)",
      };
  }
};

const WhatsAppIcon = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" />
    <path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
  </svg>
);

const parseWhatsAppFormat = (text: string) => {
  if (!text) return "";
  return text.split("\n").map((line, lineIdx) => {
    let parts: React.ReactNode[] = [line];
    
    parts = parts.flatMap((part) => {
      if (typeof part !== 'string') return part;
      const subParts = part.split(/\*(.*?)\*/g);
      return subParts.map((sub, idx) => idx % 2 === 1 ? <strong key={`b-${idx}`} style={{ fontWeight: 700, color: "#fff" }}>{sub}</strong> : sub);
    });

    parts = parts.flatMap((part) => {
      if (typeof part !== 'string') return part;
      const subParts = part.split(/_(.*?)_/g);
      return subParts.map((sub, idx) => idx % 2 === 1 ? <em key={`i-${idx}`} style={{ fontStyle: "italic", opacity: 0.9 }}>{sub}</em> : sub);
    });

    parts = parts.flatMap((part) => {
      if (typeof part !== 'string') return part;
      const subParts = part.split(/~(.*?)_/g);
      return subParts.map((sub, idx) => idx % 2 === 1 ? <span key={`s-${idx}`} style={{ textDecoration: "line-through", opacity: 0.6 }}>{sub}</span> : sub);
    });

    return <div key={lineIdx}>{parts}</div>;
  });
};

export default function GuestListPage() {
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
    sentMessages,
    loadLogs,
    loadingLogs
  } = useGuestContext();

  const [searchTerm, setSearchTerm] = useState("");
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [guestForm, setGuestForm] = useState({ name: "", phone: "", count: 1, tableId: "", message: "" });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Clear selections when filters/search changes
  useEffect(() => {
    setSelectedIds([]);
  }, [searchTerm, statusFilter]);

  // Modal Editing & Composer States
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'details' | 'composer' | 'history'>('details');
  const [customMessage, setCustomMessage] = useState("");
  const [modalTemplateType, setModalTemplateType] = useState<'invite' | 'nudge' | 'info'>('invite');
  const [sendingSMS, setSendingSMS] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertAtCursor = (text: string) => {
    const el = textareaRef.current;
    if (!el) {
      setCustomMessage(prev => prev + text);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const currentVal = el.value;
    const nextVal = currentVal.substring(0, start) + text + currentVal.substring(end);
    setCustomMessage(nextVal);
    
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + text.length, start + text.length);
    }, 10);
  };

  // Load from context templates
  const { waTemplate, nudgeTemplate, infoTemplate } = useGuestContext();

  // Sync customMessage with rendered template when template type or guest fields change
  useEffect(() => {
    if (editingGuest) {
      const template = modalTemplateType === 'invite' ? waTemplate : modalTemplateType === 'nudge' ? nudgeTemplate : infoTemplate;
      setCustomMessage(getMessagePreview(template, guestForm.name || "", id, editingGuest.id, typeof window !== "undefined" ? window.location.origin : ""));
    }
  }, [modalTemplateType, guestForm.name, guestForm.phone, editingGuest, waTemplate, nudgeTemplate, infoTemplate, id]);

  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (filterParam) {
      setStatusFilter(filterParam);
    }
  }, [searchParams, setStatusFilter]);

  const handleFilterChange = (newFilter: string) => {
    setFilterLoading(true);
    setStatusFilter(newFilter);
    setTimeout(() => {
      setFilterLoading(false);
    }, 300);
  };

  const handleOpenCreate = () => {
    setGuestForm({ name: "", phone: "", count: 1, tableId: "", message: "" });
    setShowGuestForm(true);
  };

  const handleOpenEdit = (guest: Guest) => {
    setEditingGuest(guest);
    setGuestForm({
      name: guest.name,
      phone: guest.phone || "",
      count: guest.count,
      tableId: guest.tableId || "",
      message: guest.message || ""
    });
    setActiveModalTab("details");
    setShowGuestForm(true);
  };

  const handleCloseModal = () => {
    setShowGuestForm(false);
    setEditingGuest(null);
    setGuestForm({ name: "", phone: "", count: 1, tableId: "", message: "" });
  };

  const [savingDetails, setSavingDetails] = useState(false);
  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim() || !editingGuest) return;
    setSavingDetails(true);

    try {
      const updatedGuest: any = {
        ...editingGuest,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        tableId: guestForm.tableId || null,
        message: guestForm.message || null
      };

      const saved = await saveGuest(updatedGuest);
      if (saved) {
        setGuests(prev => prev.map(x => x.id === saved.id ? saved : x));
        setEditingGuest(saved);
        success("Convidado atualizado!");
      } else {
        error("Erro ao salvar alterações.");
      }
    } catch (err: any) {
      console.error(err);
      error(err.message || "Erro ao atualizar convidado.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDeleteGuestFromModal = (gId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(gId);
        if (ok) {
          setGuests(prev => prev.filter(g => g.id !== gId));
          handleCloseModal();
          success("Convidado removido.");
        }
      }
    });
  };

  const handleModalSendWhatsApp = () => {
    if (!editingGuest) return;
    const message = customMessage;
    openWhatsAppShare({ phone: guestForm.phone || "", message });
    markAsShared(editingGuest.id);

    logWhatsAppShare(editingGuest.id, message)
      .then(() => {
        loadLogs();
      })
      .catch(err => console.error("Error logging whatsapp share", err));

    setTimeout(() => {
      success(`Mensagem aberta para ${guestForm.name}!`);
    }, 100);
  };

  const handleModalSendSMS = async () => {
    if (!editingGuest) return;
    const message = customMessage;

    setSendingSMS(true);
    openSMSShare({ phone: guestForm.phone || "", message });
    markAsShared(editingGuest.id);

    const ok = await logSentMessage(editingGuest.id, "SMS", message);
    setSendingSMS(false);

    if (ok) {
      await loadLogs();
      success(`Mensagem de SMS aberta para ${guestForm.name}!`);
    } else {
      error("Erro ao registar o envio de SMS.");
    }
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim()) return;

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

        const addedGuests: Guest[] = [];
        let currentTables = [...tables];

        for (let i = startIndex; i < rows.length; i++) {
          const row = rows[i] || [];
          const name = row[0] ? String(row[0]).trim() : "";
          const phone = row[1] ? String(row[1]).trim() : "";
          const countStr = row[2] ? String(row[2]).trim() : "";
          const tableName = row[3] ? String(row[3]).trim() : "";
          const message = row[4] ? String(row[4]).trim() : "";

          if (!name) continue;

          const count = parseInt(countStr) || 1;
          let tableId = undefined;

          if (tableName) {
            let table = currentTables.find(t => t.name.toLowerCase() === tableName.toLowerCase());
            if (!table) {
              const created = await saveTable({
                invitationId: id as string,
                name: tableName,
                capacity: 10
              } as any);
              if (created) {
                currentTables.push(created);
                table = created;
              }
            }
            if (table) tableId = table.id;
          }

          const g: any = {
            invitationId: id as string,
            name,
            phone: phone || "",
            count,
            status: "PENDING",
            tableId,
            message: message || undefined
          };
          const saved = await saveGuest(g);
          if (saved) addedGuests.push(saved);
        }

        setTables(currentTables);
        setGuests(prev => [...prev, ...addedGuests]);
        success(`${addedGuests.length} convidados adicionados!`);
      } catch (err) {
        console.error("Error parsing bulk upload:", err);
        error("Erro ao processar o ficheiro. Certifique-se de que é um formato válido (.csv, .xls ou .xlsx).");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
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

          <div className="guests-actions-row" style={{ display: "flex", justifyContent: "space-between", gap: "1rem", marginBottom: "2rem", flexWrap: "wrap" }}>
            <div className="input-wrap guests-search-container" style={{ maxWidth: 400, flex: 1 }}>
              <Search className="input-icon" size={17} />
              <input type="text" placeholder="Procurar convidados..." className="input" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <div className="guests-buttons-row" style={{ display: "flex", gap: "0.75rem" }}>
              <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} onClick={downloadCSVTemplate}>
                <Download size={16} /> Template CSV
              </button>
              <div style={{ position: "relative" }}>
                <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }}>
                  <Upload size={16} /> Bulk Upload (Excel/CSV)
                </button>
                <input type="file" accept=".csv, .xls, .xlsx" onChange={handleBulkUpload} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} title="Carregar ficheiro CSV ou Excel" />
              </div>
              <button type="button" className="btn btn-primary" style={{ color: "white" }} onClick={handleOpenCreate}>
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
                      <tr
                        key={g.id}
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (
                            target.closest("input") ||
                            target.closest("select") ||
                            target.closest("button") ||
                            target.closest("a")
                          ) {
                            return;
                          }
                          handleOpenEdit(g);
                        }}
                        style={{
                          borderBottom: "1px solid hsl(var(--border))",
                          background: selectedIds.includes(g.id) ? "hsl(var(--p)/0.05)" : "transparent",
                          cursor: "pointer"
                        }}
                      >
                        <td style={{ padding: "1.25rem 1.5rem" }} data-label="Selecionar">
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                            <input
                              className="custom-checkbox"
                              type="checkbox"
                              checked={selectedIds.includes(g.id)}
                              onChange={() => toggleSelect(g.id)}
                              style={{ cursor: "pointer", touchAction: "manipulation" }}
                            />
                          </div>
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem", fontWeight: 600 }} data-label="Nome">
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <span>{g.name}</span>
                            {!inv.isPaid && g.id === testGuestId && (
                              <span style={{ background: "hsl(145 60% 50% / 0.15)", color: "hsl(145 60% 45%)", fontSize: "0.68rem", padding: "0.15rem 0.5rem", borderRadius: "999px", fontWeight: 700 }} title="Este convite pessoal está ativo para testar as funcionalidades do convite.">Teste de Fluxo</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem", color: "hsl(var(--fg2))", fontSize: "0.9rem" }} data-label="Contacto">{g.phone || "—"}</td>
                        <td style={{ padding: "1.25rem 1.5rem" }} data-label="Pessoas">
                          <span style={{ padding: "0.25rem 0.75rem", borderRadius: "999px", background: "hsl(var(--card2))", fontSize: "0.85rem", fontWeight: 600 }}>{g.count}</span>
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem" }} data-label="Mesa">
                          <select
                            className="input"
                            style={{ padding: "0.35rem 0.75rem", height: "auto", width: "auto", fontSize: "0.85rem", borderRadius: "0.75rem", background: "hsl(var(--bg2))", border: "1px solid hsl(var(--border))" }}
                            value={g.tableId || ""}
                            onChange={async (e) => {
                              const updated = await saveGuest({ ...g, tableId: e.target.value || undefined });
                              if (updated) {
                                setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
                              }
                            }}
                          >
                            <option value="">Sem Mesa</option>
                            {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem" }} data-label="Status">
                          {(() => {
                            const config = getStatusConfig(g.status);
                            return (
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(g.id)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.5rem",
                                  padding: "0.45rem 0.85rem",
                                  borderRadius: "999px",
                                  border: config.border,
                                  cursor: "pointer",
                                  fontSize: "0.75rem",
                                  fontWeight: 700,
                                  background: config.bg,
                                  color: config.color,
                                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                                  boxShadow: "0 2px 8px " + config.shadow,
                                  touchAction: "manipulation",
                                  WebkitTapHighlightColor: "transparent"
                                }}
                              >
                                <span
                                  style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: "50%",
                                    background: config.color,
                                    boxShadow: "0 0 8px " + config.color,
                                    animation: "pulse 2s infinite"
                                  }}
                                />
                                {config.label}
                              </button>
                            );
                          })()}
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem" }} data-label="Visualizações">
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.85rem", color: g.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2))", fontWeight: g.openedCount ? 700 : 500 }} title={`${g.openedCount ?? 0} visualizações`}>
                            <Eye size={14} /> {g.openedCount ?? 0}
                          </span>
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem" }} data-label="Convite">
                          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                            {sharedGuestIds.includes(g.id) && (
                              <span style={{
                                fontSize: "0.65rem", fontWeight: 700,
                                color: "hsl(145 60% 42%)",
                                background: "hsl(145 60% 50%/0.1)",
                                border: "1px solid hsl(145 60% 50%/0.2)",
                                borderRadius: "999px",
                                padding: "0.2rem 0.5rem",
                                display: "inline-flex", alignItems: "center", gap: "0.2rem",
                                flexShrink: 0, whiteSpace: "nowrap"
                              }}>✓ Enviado</span>
                            )}
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={!inv.isPaid && g.id !== testGuestId}
                              style={{
                                padding: "0.5rem",
                                fontSize: "0.75rem",
                                background: copiedId === g.id ? "hsl(145 60% 50% / 0.1)" : "hsl(var(--bg2))",
                                color: copiedId === g.id ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "0.75rem",
                                transition: "all 0.2s ease",
                                opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                                cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                              }}
                              onClick={() => {
                                const path = generateSlugPath(id, g.id);
                                const url = `${window.location.origin}${path}`;
                                navigator.clipboard.writeText(url);
                                setCopiedId(g.id);
                                setTimeout(() => setCopiedId(null), 2000);
                                success("Link copiado!");
                              }}
                              title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "Copiar Link"}
                            >
                              {copiedId === g.id ? <Check size={14} /> : <Copy size={14} />}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={!inv.isPaid && g.id !== testGuestId}
                              style={{
                                padding: "0.5rem",
                                fontSize: "0.75rem",
                                background: "hsl(145 60% 50% / 0.08)",
                                color: "hsl(145 60% 45%)",
                                border: "1px solid hsl(145 60% 50% / 0.2)",
                                borderRadius: "0.75rem",
                                transition: "all 0.2s ease",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                                cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                              }}
                              onClick={() => handleWhatsAppShare(g)}
                              title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "Enviar por WhatsApp"}
                            >
                              <WhatsAppIcon size={14} />
                            </button>

                            {!inv.isPaid && g.id !== testGuestId ? (
                              <button
                                type="button"
                                className="btn btn-ghost"
                                disabled
                                style={{
                                  padding: "0.5rem",
                                  fontSize: "0.75rem",
                                  background: "hsl(var(--bg2))",
                                  color: "hsl(var(--fg2))",
                                  border: "1px solid hsl(var(--border))",
                                  borderRadius: "0.75rem",
                                  transition: "all 0.2s ease",
                                  opacity: 0.5,
                                  cursor: "not-allowed",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center"
                                }}
                                title="Ativação necessária"
                              >
                                <ExternalLink size={14} />
                              </button>
                            ) : (
                              <a
                                href={`${generateSlugPath(id, g.id)}`}
                                target="_blank"
                                className="btn btn-ghost"
                                style={{
                                  padding: "0.5rem",
                                  fontSize: "0.75rem",
                                  textDecoration: "none",
                                  background: "hsl(var(--bg2))",
                                  color: "hsl(var(--fg2))",
                                  border: "1px solid hsl(var(--border))",
                                  borderRadius: "0.75rem",
                                  transition: "all 0.2s ease"
                                }}
                                title="Ver Convite"
                              >
                                <ExternalLink size={14} />
                              </a>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "1.25rem 1.5rem", textAlign: "right" }} data-label="Acções">
                          <button type="button" className="btn btn-ghost" style={{ color: "hsl(var(--error))", padding: "0.5rem", background: "hsl(var(--error)/0.05)", border: "1px solid hsl(var(--error)/0.1)", borderRadius: "0.75rem" }} onClick={() => handleDeleteGuest(g.id)}>
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Guest List */}
              <div className="mobile-list-only">
                {filteredGuests.map(g => (
                  <div
                    key={g.id}
                    className="glass"
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (
                        target.closest("input") ||
                        target.closest("select") ||
                        target.closest("button") ||
                        target.closest("a")
                      ) {
                        return;
                      }
                      handleOpenEdit(g);
                    }}
                    style={{
                      padding: "1.25rem",
                      borderRadius: "1.25rem",
                      border: `1px solid ${selectedIds.includes(g.id) ? 'hsl(var(--p)/0.4)' : 'hsl(var(--border))'}`,
                      background: selectedIds.includes(g.id) ? "linear-gradient(135deg, hsl(var(--card)), hsl(var(--p)/0.03))" : "hsl(var(--card))",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.85rem",
                      position: "relative",
                      cursor: "pointer"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <input
                          className="custom-checkbox"
                          type="checkbox"
                          checked={selectedIds.includes(g.id)}
                          onChange={() => toggleSelect(g.id)}
                          style={{ cursor: "pointer", touchAction: "manipulation", flexShrink: 0 }}
                        />
                        <div style={{ display: "flex", flexDirection: "column" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                            <span style={{ fontWeight: 700, fontSize: "1rem", color: "hsl(var(--fg))" }}>{g.name}</span>
                            {!inv.isPaid && g.id === testGuestId && (
                              <span style={{ background: "hsl(145 60% 50% / 0.15)", color: "hsl(145 60% 45%)", fontSize: "0.68rem", padding: "0.15rem 0.5rem", borderRadius: "999px", fontWeight: 700 }}>Teste de Fluxo</span>
                            )}
                          </div>
                          {g.phone && (
                            <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginTop: "0.15rem" }}>{g.phone}</span>
                          )}
                        </div>
                      </div>

                      {(() => {
                        const config = getStatusConfig(g.status);
                        return (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(g.id)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.4rem",
                              padding: "0.35rem 0.75rem",
                              borderRadius: "999px",
                              border: config.border,
                              cursor: "pointer",
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              background: config.bg,
                              color: config.color,
                              flexShrink: 0
                            }}
                          >
                            <span
                              style={{
                                width: 5,
                                height: 5,
                                borderRadius: "50%",
                                background: config.color
                              }}
                            />
                            {config.label}
                          </button>
                        );
                      })()}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", borderTop: "1px solid hsl(var(--border)/0.5)", paddingTop: "0.75rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                        <span style={{ padding: "0.25rem 0.65rem", borderRadius: "0.5rem", background: "hsl(var(--card2))", fontSize: "0.75rem", fontWeight: 700, border: "1px solid hsl(var(--border))" }}>
                          {g.count} {g.count === 1 ? "pax" : "paxs"}
                        </span>
                        <span style={{ 
                          padding: "0.25rem 0.65rem", 
                          borderRadius: "0.5rem", 
                          background: g.openedCount ? "hsl(var(--p)/0.1)" : "hsl(var(--card2))", 
                          color: g.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2))",
                          fontSize: "0.75rem", 
                          fontWeight: 700, 
                          border: "1px solid " + (g.openedCount ? "hsl(var(--p)/0.2)" : "hsl(var(--border))"),
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem"
                        }} title={`${g.openedCount ?? 0} visualizações`}>
                          <Eye size={12} /> {g.openedCount ?? 0}
                        </span>

                        <select
                          className="input"
                          style={{
                            padding: "0.25rem 0.5rem",
                            height: "auto",
                            width: "auto",
                            fontSize: "0.75rem",
                            borderRadius: "0.5rem",
                            background: "hsl(var(--bg2))",
                            border: "1px solid hsl(var(--border))",
                            color: "hsl(var(--fg))",
                            fontWeight: 500
                          }}
                          value={g.tableId || ""}
                          onChange={async (e) => {
                            const updated = await saveGuest({ ...g, tableId: e.target.value || undefined });
                            if (updated) {
                              setGuests(prev => prev.map(x => x.id === g.id ? updated : x));
                            }
                          }}
                        >
                          <option value="">Sem Mesa</option>
                          {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>

                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={!inv.isPaid && g.id !== testGuestId}
                          style={{
                            padding: "0.4rem",
                            background: copiedId === g.id ? "hsl(145 60% 50% / 0.1)" : "hsl(var(--bg2))",
                            color: copiedId === g.id ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "0.5rem",
                            display: "flex",
                            alignItems: "center",
                            opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                            cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                          }}
                          onClick={() => {
                            const path = generateSlugPath(id, g.id);
                            const url = `${window.location.origin}${path}`;
                            navigator.clipboard.writeText(url);
                            setCopiedId(g.id);
                            setTimeout(() => setCopiedId(null), 2000);
                            success("Link copiado!");
                          }}
                          title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "Copiar Link"}
                        >
                          {copiedId === g.id ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={!inv.isPaid && g.id !== testGuestId}
                          style={{
                            padding: "0.4rem",
                            background: "hsl(145 60% 50% / 0.08)",
                            color: "hsl(145 60% 45%)",
                            border: "1px solid hsl(145 60% 50% / 0.2)",
                            borderRadius: "0.5rem",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            opacity: (!inv.isPaid && g.id !== testGuestId) ? 0.5 : 1,
                            cursor: (!inv.isPaid && g.id !== testGuestId) ? "not-allowed" : "pointer"
                          }}
                          onClick={() => handleWhatsAppShare(g)}
                          title={(!inv.isPaid && g.id !== testGuestId) ? "Ativação necessária" : "WhatsApp"}
                        >
                          <WhatsAppIcon size={13} />
                        </button>

                        {!inv.isPaid && g.id !== testGuestId ? (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled
                            style={{
                              padding: "0.4rem",
                              background: "hsl(var(--bg2))",
                              color: "hsl(var(--fg2))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "0.5rem",
                              display: "flex",
                              alignItems: "center",
                              opacity: 0.5,
                              cursor: "not-allowed"
                            }}
                            title="Ativação necessária"
                          >
                            <ExternalLink size={13} />
                          </button>
                        ) : (
                          <a
                            href={`${generateSlugPath(id, g.id)}`}
                            target="_blank"
                            className="btn btn-ghost"
                            style={{
                              padding: "0.4rem",
                              background: "hsl(var(--bg2))",
                              color: "hsl(var(--fg2))",
                              border: "1px solid hsl(var(--border))",
                              borderRadius: "0.5rem",
                              display: "flex",
                              alignItems: "center"
                            }}
                            title="Ver Convite"
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}

                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{
                            color: "hsl(var(--error))",
                            padding: "0.4rem",
                            background: "hsl(var(--error)/0.05)",
                            border: "1px solid hsl(var(--error)/0.1)",
                            borderRadius: "0.5rem",
                            display: "flex",
                            alignItems: "center"
                          }}
                          onClick={() => handleDeleteGuest(g.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bulk Actions Floating Bar */}
              {selectedIds.length > 0 && (
                <div style={{ position: "fixed", bottom: "2rem", left: "50%", transform: "translateX(-50%)", zIndex: 100, width: "100%", maxWidth: 650, padding: "0 1rem" }}>
                  <div className="glass bulk-bar-container" style={{ padding: "0.75rem 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1.5rem", boxShadow: "0 25px 60px rgba(0,0,0,0.3)", border: `2px solid hsl(var(--p))`, borderRadius: "1.5rem" }}>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
                      {selectedIds.length} convidados selecionados
                    </div>
                    <div className="bulk-bar-actions" style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                      <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem", background: "hsl(145 60% 50% / 0.1)", color: "hsl(145 60% 50%)", padding: "0.5rem 1rem" }} onClick={() => handleBulkStatus('CONFIRMED')}>
                        <Check size={16} /> <span className="bulk-btn-text">Confirmar</span>
                      </button>
                      <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem", background: "hsl(var(--p) / 0.1)", color: "hsl(var(--p))", padding: "0.5rem 1rem" }} onClick={() => handleBulkStatus('PENDING')}>
                        <Calendar size={16} /> <span className="bulk-btn-text">Pendente</span>
                      </button>
                      <div style={{ width: 1, height: 24, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
                      <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem", color: "hsl(var(--error))", padding: "0.5rem" }} onClick={handleBulkDelete} title="Eliminar selecionados">
                        <Trash2 size={16} />
                      </button>
                      <button type="button" className="btn btn-ghost" style={{ padding: "0.5rem" }} onClick={() => setSelectedIds([])} title="Limpar seleção">
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Guest Modal Form */}
      {showGuestForm && (
        <div 
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCloseModal();
            }
          }}
          style={{ 
            position: "fixed", 
            inset: 0, 
            background: "rgba(0,0,0,0.75)", 
            backdropFilter: "blur(12px)", 
            display: "flex", 
            alignItems: "center", 
            justifyContent: "center", 
            zIndex: 300, 
            padding: "2rem 1rem",
            overflowY: "auto"
          }}
        >
          <div className="auth-card modal-container anim-up" style={{ 
            width: "100%", 
            maxWidth: editingGuest && activeModalTab === 'composer' ? 960 : 520, 
            maxHeight: "calc(100vh - 4rem)", 
            overflowY: "auto",
            boxSizing: "border-box",
            transition: "max-width 0.25s ease, background 0.3s ease, border-color 0.3s ease",
            background: "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
            border: "1px solid hsl(var(--border))",
            boxShadow: "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
            padding: "2rem"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h2 style={{ fontSize: "1.4rem", fontWeight: 700, fontFamily: "var(--serif)" }}>
                {editingGuest ? "Editar Convidado" : "Novo Convidado"}
              </h2>
              <button 
                type="button" 
                onClick={handleCloseModal} 
                className="btn btn-ghost" 
                style={{ 
                  padding: "0.4rem", 
                  borderRadius: "50%", 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  width: "2.25rem", 
                  height: "2.25rem",
                  transition: "all 0.2s"
                }}
              >
                <X size={18} />
              </button>
            </div>

            {editingGuest && (
              <div style={{ 
                display: "flex", 
                background: "hsl(var(--bg2)/0.6)", 
                padding: "0.3rem",
                borderRadius: "0.85rem",
                border: "1px solid hsl(var(--border))",
                marginBottom: "1.5rem",
                gap: "0.25rem"
              }}>
                {(['details', 'composer', 'history'] as const).map(tab => {
                  const label = tab === 'details' ? 'Detalhes' : tab === 'composer' ? 'Mensagem' : 'Histórico';
                  const isSelected = activeModalTab === tab;
                  const Icon = tab === 'details' ? User : tab === 'composer' ? MessageSquare : Calendar;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveModalTab(tab)}
                      style={{
                        flex: 1,
                        padding: "0.6rem 0.5rem",
                        background: isSelected ? "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2)))" : "transparent",
                        border: "none",
                        borderRadius: "0.65rem",
                        color: isSelected ? "white" : "hsl(var(--fg2))",
                        fontWeight: 600,
                        fontSize: "0.85rem",
                        cursor: "pointer",
                        transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
                        boxShadow: isSelected ? "0 4px 12px hsl(var(--p)/0.25)" : "none",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.4rem",
                        whiteSpace: "nowrap"
                      }}
                    >
                      <Icon size={14} />
                      <span style={{ fontSize: "0.82rem" }}>{label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {!editingGuest ? (
              <form onSubmit={handleAddGuest} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div className="field">
                  <label className="label">Nome do Convidado / Família</label>
                  <div className="input-wrap">
                    <User className="input-icon" size={17} />
                    <input type="text" required className="input" placeholder="Ex: Família Silva" value={guestForm.name} onChange={e => setGuestForm(p => ({ ...p, name: e.target.value }))} />
                  </div>
                </div>
                <div className="field">
                  <label className="label">Telemóvel (Opcional)</label>
                  <div className="input-wrap">
                    <Phone className="input-icon" size={17} />
                    <input type="tel" className="input" placeholder="84 000 0000" value={guestForm.phone} onChange={e => setGuestForm(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div className="field">
                    <label className="label">Nº de Pessoas</label>
                    <div className="input-wrap">
                      <Users className="input-icon" size={17} />
                      <input type="number" min="1" className="input" value={guestForm.count} onChange={e => setGuestForm(p => ({ ...p, count: parseInt(e.target.value) || 1 }))} />
                    </div>
                  </div>
                  <div className="field">
                    <label className="label">Mesa (Opcional)</label>
                    <div className="input-wrap">
                      <svg className="input-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16"/><path d="M4 18h16"/><path d="M4 6h16"/><path d="M12 6v12"/></svg>
                      <select className="input" value={guestForm.tableId} onChange={e => setGuestForm(p => ({ ...p, tableId: e.target.value }))}>
                        <option value="">Sem Mesa</option>
                        {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                
                <div className="field">
                  <label className="label">Mensagem Personalizada do Convite (Opcional)</label>
                  <textarea
                    className="input"
                    rows={3}
                    style={{
                      borderRadius: "1rem",
                      background: "hsl(var(--card2))",
                      border: "1px solid hsl(var(--border))",
                      color: "hsl(var(--fg))",
                      padding: "1rem 1.25rem",
                      fontSize: "0.95rem",
                      lineHeight: 1.45,
                      resize: "vertical"
                    }}
                    placeholder="Mensagem específica para este convidado. Deixe em branco para usar a mensagem padrão do convite."
                    value={guestForm.message}
                    onChange={e => setGuestForm(p => ({ ...p, message: e.target.value }))}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ color: "white", marginTop: "1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", width: "100%" }}>
                  <UserPlus size={16} />
                  <span>Adicionar Convidado</span>
                </button>
              </form>
            ) : (
              <div>
                {activeModalTab === 'details' && (
                  <form onSubmit={handleSaveDetails} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                    <div className="field">
                      <label className="label">Nome do Convidado / Família</label>
                      <div className="input-wrap">
                        <User className="input-icon" size={17} />
                        <input type="text" required className="input" placeholder="Ex: Família Silva" value={guestForm.name} onChange={e => setGuestForm(p => ({ ...p, name: e.target.value }))} />
                      </div>
                    </div>
                    <div className="field">
                      <label className="label">Telemóvel (Opcional)</label>
                      <div className="input-wrap">
                        <Phone className="input-icon" size={17} />
                        <input type="tel" className="input" placeholder="84 000 0000" value={guestForm.phone} onChange={e => setGuestForm(p => ({ ...p, phone: e.target.value }))} />
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div className="field">
                        <label className="label">Nº de Pessoas</label>
                        <div className="input-wrap">
                          <Users className="input-icon" size={17} />
                          <input type="number" min="1" className="input" value={guestForm.count} onChange={e => setGuestForm(p => ({ ...p, count: parseInt(e.target.value) || 1 }))} />
                        </div>
                      </div>
                      <div className="field">
                        <label className="label">Mesa (Opcional)</label>
                        <div className="input-wrap">
                          <svg className="input-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h16"/><path d="M4 18h16"/><path d="M4 6h16"/><path d="M12 6v12"/></svg>
                          <select className="input" value={guestForm.tableId} onChange={e => setGuestForm(p => ({ ...p, tableId: e.target.value }))}>
                            <option value="">Sem Mesa</option>
                            {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                    
                    <div className="field">
                      <label className="label">Mensagem Personalizada do Convite (Opcional)</label>
                      <textarea
                        className="input"
                        rows={3}
                        style={{
                          borderRadius: "1rem",
                          background: "hsl(var(--card2))",
                          border: "1px solid hsl(var(--border))",
                          color: "hsl(var(--fg))",
                          padding: "1rem 1.25rem",
                          fontSize: "0.95rem",
                          lineHeight: 1.45,
                          resize: "vertical"
                        }}
                        placeholder="Mensagem específica para este convidado. Deixe em branco para usar a mensagem padrão do convite."
                        value={guestForm.message}
                        onChange={e => setGuestForm(p => ({ ...p, message: e.target.value }))}
                      />
                    </div>

                    <button type="submit" disabled={savingDetails} className="btn btn-primary" style={{ color: "white", marginTop: "1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", width: "100%" }}>
                      {savingDetails ? (
                        <>
                          <Loader2 size={16} className="spin" />
                          <span>A salvar...</span>
                        </>
                      ) : (
                        <>
                          <Check size={16} />
                          <span>Salvar Alterações</span>
                        </>
                      )}
                    </button>

                    <div style={{
                      marginTop: "2rem",
                      padding: "1.25rem",
                      borderRadius: "1.25rem",
                      border: "1px dashed hsl(var(--error) / 0.4)",
                      background: "hsl(var(--error) / 0.03)",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "hsl(var(--error))" }}>
                          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                          <line x1="12" y1="9" x2="12" y2="13"/>
                          <line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                        <h3 style={{ fontSize: "0.9rem", fontWeight: 700, color: "hsl(var(--error))", margin: 0 }}>
                          Zona de Perigo
                        </h3>
                      </div>
                      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2) / 0.8)", marginBottom: "1rem", lineHeight: "1.4" }}>
                        Ao excluir este convidado, todas as informações associadas e logs serão removidos. Esta ação não pode ser desfeita.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleDeleteGuestFromModal(editingGuest.id)}
                        className="btn"
                        style={{
                          background: "hsl(var(--error)/0.1)",
                          border: "1px solid hsl(var(--error)/0.3)",
                          color: "hsl(var(--error))",
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                          fontSize: "0.85rem",
                          padding: "0.75rem",
                          borderRadius: "999px",
                          fontWeight: 600,
                          transition: "all 0.2s"
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "hsl(var(--error)/0.2)";
                          e.currentTarget.style.borderColor = "hsl(var(--error)/0.5)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "hsl(var(--error)/0.1)";
                          e.currentTarget.style.borderColor = "hsl(var(--error)/0.3)";
                        }}
                      >
                        <Trash2 size={15} />
                        <span>Excluir Convidado</span>
                      </button>
                    </div>
                  </form>
                )}

                {activeModalTab === 'composer' && (
                  <div>
                    {!(guestForm.phone && guestForm.phone.trim().length > 0) ? (
                      <div style={{
                        padding: "1rem 1.25rem",
                        borderRadius: "12px",
                        background: "hsl(35 80% 50%/0.08)",
                        border: "1px solid hsl(35 80% 50%/0.2)",
                        color: "hsl(35 80% 38%)",
                        fontSize: "0.85rem",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "0.75rem",
                        lineHeight: 1.4
                      }}>
                        <span style={{ fontSize: "1.1rem" }}>⚠️</span>
                        <span>
                          Adicione um telemóvel no separador &quot;Detalhes&quot; para poder enviar mensagens diretas via WhatsApp ou SMS.
                        </span>
                      </div>
                    ) : (
                      <div className="modal-composer-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                          <div className="field">
                            <label className="label" style={{ fontSize: "0.8rem" }}>Selecione o Modelo</label>
                            <div className="template-pills-row" style={{ 
                              display: "flex", 
                              gap: "0.25rem",
                              background: "hsl(var(--bg2)/0.6)",
                              padding: "0.25rem",
                              borderRadius: "0.75rem",
                              border: "1px solid hsl(var(--border))"
                            }}>
                              {['invite', 'nudge', 'info'].map((t) => {
                                const label = t === 'invite' ? 'Convite' : t === 'nudge' ? 'Lembrete' : 'Mesa';
                                const emoji = t === 'invite' ? '📩' : t === 'nudge' ? '⏰' : '🎉';
                                const isSelected = modalTemplateType === t;
                                return (
                                  <button
                                    key={t}
                                    type="button"
                                    onClick={() => setModalTemplateType(t as 'invite' | 'nudge' | 'info')}
                                    style={{
                                      flex: 1,
                                      padding: "0.5rem 0.5rem",
                                      borderRadius: "0.55rem",
                                      border: "none",
                                      background: isSelected ? "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2)))" : "transparent",
                                      color: isSelected ? "white" : "hsl(var(--fg2))",
                                      fontSize: "0.82rem",
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      gap: "0.35rem",
                                      transition: "all 0.25s ease",
                                      boxShadow: isSelected ? "0 4px 12px hsl(var(--p)/0.2)" : "none"
                                    }}
                                  >
                                    <span>{emoji}</span>
                                    <span>{label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="field" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <label className="label" style={{ fontSize: "0.8rem", margin: 0 }}>Texto da Mensagem</label>
                              <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2)/0.5)" }}>{customMessage.length} caracteres</span>
                            </div>
                            <textarea
                              ref={textareaRef}
                              value={customMessage}
                              onChange={e => setCustomMessage(e.target.value)}
                              rows={6}
                              className="input"
                              style={{
                                background: "hsl(var(--card2))",
                                border: "1px solid hsl(var(--border))",
                                borderRadius: "12px",
                                padding: "1rem",
                                fontSize: "0.86rem",
                                color: "hsl(var(--fg))",
                                lineHeight: 1.45,
                                fontFamily: "var(--font)",
                                resize: "vertical",
                                width: "100%",
                                boxSizing: "border-box"
                              }}
                            />
                          </div>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
                            <span style={{ fontSize: "0.74rem", color: "hsl(var(--fg2)/0.65)", marginRight: "0.2rem" }}>Tags:</span>
                            {[
                              { label: "Nome do Convidado", code: "{{nome}}" },
                              { label: "Link do Convite", code: "{{link}}" },
                            ].map(v => (
                              <button
                                key={v.code}
                                type="button"
                                onClick={() => insertAtCursor(v.code)}
                                style={{
                                  padding: "0.3rem 0.6rem",
                                  borderRadius: "20px",
                                  border: "1px solid hsl(var(--p)/0.2)",
                                  background: "hsl(var(--p)/0.05)",
                                  color: "hsl(var(--p))",
                                  fontSize: "0.74rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.25rem",
                                  transition: "all 0.2s"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.background = "hsl(var(--p)/0.1)";
                                  e.currentTarget.style.borderColor = "hsl(var(--p)/0.4)";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.background = "hsl(var(--p)/0.05)";
                                  e.currentTarget.style.borderColor = "hsl(var(--p)/0.2)";
                                }}
                              >
                                <span>➕</span>
                                <span>{v.label}</span>
                              </button>
                            ))}
                          </div>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
                            <span style={{ fontSize: "0.74rem", color: "hsl(var(--fg2)/0.65)", marginRight: "0.2rem" }}>Emojis:</span>
                            {["💍", "💖", "🥂", "🌸", "✨", "💐", "🕊️", "🥰", "🤵", "🎉"].map(emoji => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => insertAtCursor(emoji)}
                                style={{
                                  padding: "0.3rem 0.5rem",
                                  borderRadius: "6px",
                                  border: "1px solid hsl(var(--border))",
                                  background: "hsl(var(--card))",
                                  fontSize: "0.85rem",
                                  cursor: "pointer",
                                  transition: "all 0.15s"
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.borderColor = "hsl(var(--p)/0.4)";
                                  e.currentTarget.style.background = "hsl(var(--card2))";
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.borderColor = "hsl(var(--border))";
                                  e.currentTarget.style.background = "hsl(var(--card))";
                                }}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", width: "100%" }}>
                            <button
                              type="button"
                              onClick={handleModalSendWhatsApp}
                              className="btn"
                              style={{ color: "white", width: "100%", padding: "0.8rem", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.9rem", fontWeight: 700, background: "#25D366", border: "none", cursor: "pointer" }}
                            >
                              <WhatsAppIcon size={16} />
                              <span>Enviar pelo WhatsApp</span>
                            </button>
                            <button
                              type="button"
                              disabled={sendingSMS}
                              onClick={handleModalSendSMS}
                              className="btn btn-primary"
                              style={{ color: "white", width: "100%", padding: "0.8rem", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.9rem", fontWeight: 700 }}
                            >
                              {sendingSMS ? (
                                <Loader2 className="spin" size={15} />
                              ) : (
                                <Send size={15} />
                              )}
                              <span>Enviar por SMS (Telemóvel)</span>
                            </button>
                          </div>
                        </div>

                        <div className="desktop-preview-only" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                          <label className="label" style={{ fontSize: "0.8rem" }}>Antevisão da Mensagem</label>
                          <div style={{
                            background: "#0b141a",
                            borderRadius: "1.25rem",
                            overflow: "hidden",
                            border: "1px solid #2a3942",
                            fontFamily: "var(--font)",
                            boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
                            textAlign: "left"
                          }}>
                            <div style={{
                              background: "#202c33",
                              padding: "0.65rem 1rem",
                              display: "flex", alignItems: "center", gap: "0.75rem",
                              borderBottom: "1px solid #121b22"
                            }}>
                              {(() => {
                                const initials = guestForm.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                                const hue = guestForm.name.split("").reduce((h: number, c: string) => (h * 31 + c.charCodeAt(0)) % 360, 0);
                                return (
                                  <div style={{ width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue+40)%360} 70% 60%))`, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 800, fontSize: "0.85rem", flexShrink: 0 }}>{initials}</div>
                                );
                              })()}
                              <div>
                                <div style={{ color: "#e9edef", fontWeight: 700, fontSize: "0.9rem", lineHeight: 1.2 }}>{guestForm.name}</div>
                                <div style={{ color: "#8696a0", fontSize: "0.7rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#25D366" }} />
                                  online
                                </div>
                              </div>
                              <div style={{ marginLeft: "auto", display: "flex", gap: "1.2rem", color: "#aebac1", fontSize: "1rem" }}>
                                <span>📹</span>
                                <span>📞</span>
                                <span>⋮</span>
                              </div>
                            </div>
                            <div style={{ 
                              padding: "1.25rem 0.85rem", 
                              minHeight: 180,
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "flex-end",
                              alignItems: "flex-end",
                              background: "#0b141a",
                              backgroundImage: "radial-gradient(#1f2c34 0.8px, transparent 0.8px), radial-gradient(#1f2c34 0.8px, #0b141a 0.8px)",
                              backgroundSize: "16px 16px",
                              backgroundPosition: "0 0, 8px 8px",
                            }}>
                              <div style={{
                                background: "#005c4b",
                                borderRadius: "0.6rem 0.6rem 0 0.6rem",
                                padding: "0.65rem 0.85rem",
                                maxWidth: "88%",
                                display: "inline-flex",
                                flexDirection: "column",
                                gap: "0.25rem",
                                position: "relative",
                                boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                              }}>
                                <div style={{
                                  position: "absolute",
                                  right: "-6px",
                                  top: 0,
                                  width: 0,
                                  height: 0,
                                  borderStyle: "solid",
                                  borderWidth: "0 0 10px 8px",
                                  borderColor: "transparent transparent transparent #005c4b"
                                }} />
                                
                                <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.5, wordBreak: "break-word", overflowWrap: "break-word", color: "#e9edef", fontSize: "0.86rem" }}>
                                  {parseWhatsAppFormat(customMessage)}
                                </div>
                                <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "0.15rem", marginTop: "0.1rem" }}>
                                  <span style={{ fontSize: "0.6rem", color: "#8696a0", opacity: 0.8 }}>
                                    {new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                  <svg viewBox="0 0 16 15" width="13" height="12" fill="none">
                                    <path d="M15 3L8.5 9.5L5.5 6.5M11.5 3L8.5 6M2 7.5L5 10.5" stroke="#53bdeb" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                </div>
                              </div>
                            </div>

                            <div style={{
                              background: "#1f2c34",
                              padding: "0.5rem 0.75rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                              borderTop: "1px solid #2a3942"
                            }}>
                              <div style={{
                                background: "#2a3942",
                                borderRadius: "999px",
                                padding: "0.4rem 0.75rem",
                                display: "flex",
                                alignItems: "center",
                                flex: 1,
                                gap: "0.65rem",
                                color: "#8696a0",
                                fontSize: "0.85rem"
                              }}>
                                <span style={{ fontSize: "1.1rem" }}>😊</span>
                                <span style={{ flex: 1, color: "#8696a0", opacity: 0.85 }}>Mensagem</span>
                                <span style={{ transform: "rotate(45deg)", fontSize: "1.05rem" }}>📎</span>
                                <span style={{ fontSize: "1.1rem" }}>📷</span>
                              </div>
                              <div style={{
                                width: 32,
                                height: 32,
                                borderRadius: "50%",
                                background: "#00a884",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "white",
                                fontSize: "0.9rem",
                                flexShrink: 0
                              }}>
                                🎤
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeModalTab === 'history' && (
                  <div>
                    {(() => {
                      const guestLogs = sentMessages.filter(log => log.guestId === editingGuest.id);
                      if (loadingLogs) {
                        return (
                          <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
                            <Loader2 size={24} className="spin" style={{ color: "hsl(var(--p))" }} />
                          </div>
                        );
                      }
                      if (guestLogs.length === 0) {
                        return (
                          <div style={{
                            padding: "2.5rem 1rem",
                            textAlign: "center",
                            borderRadius: "14px",
                            background: "hsl(var(--fg)/0.01)",
                            border: "1px dashed hsl(var(--border))",
                            color: "hsl(var(--fg2)/0.5)",
                            fontSize: "0.85rem"
                          }}>
                            Nenhuma mensagem enviada para este convidado.
                          </div>
                        );
                      }
                      return (
                        <div style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "1rem",
                          maxHeight: "350px",
                          overflowY: "auto",
                          paddingRight: "0.25rem"
                        }}>
                          {guestLogs.map(log => {
                            const date = new Date(log.createdAt);
                            const isWA = log.channel === "WHATSAPP";
                            return (
                              <div key={log.id} style={{
                                display: "flex",
                                flexDirection: "column",
                                alignItems: isWA ? "flex-end" : "flex-start",
                                width: "100%"
                              }}>
                                <div style={{ 
                                  display: "flex", 
                                  alignItems: "center", 
                                  gap: "0.4rem", 
                                  fontSize: "0.72rem", 
                                  color: "hsl(var(--fg2)/0.65)",
                                  marginBottom: "0.25rem",
                                  padding: "0 0.25rem"
                                }}>
                                  <span>{isWA ? "🟢 WhatsApp" : "🔵 SMS"}</span>
                                  <span>•</span>
                                  <span>{date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                  {log.status === "SENT" ? (
                                    <span style={{ color: "hsl(145 60% 45%)", fontWeight: 700 }}>✓ Enviada</span>
                                  ) : (
                                    <span style={{ color: "hsl(0 80% 60%)", fontWeight: 700 }}>❌ Falhou</span>
                                  )}
                                </div>
                                <div style={{
                                  background: isWA ? "hsl(145 60% 45% / 0.07)" : "hsl(var(--p)/0.06)",
                                  border: isWA ? "1px solid hsl(145 60% 45% / 0.15)" : "1px solid hsl(var(--p)/0.15)",
                                  borderRadius: isWA ? "12px 12px 0 12px" : "12px 12px 12px 0",
                                  padding: "0.85rem 1rem",
                                  fontSize: "0.84rem",
                                  color: "hsl(var(--fg))",
                                  maxWidth: "85%",
                                  lineHeight: 1.45,
                                  whiteSpace: "pre-wrap",
                                  wordBreak: "break-word",
                                  boxShadow: "0 2px 8px rgba(0,0,0,0.01)",
                                  position: "relative"
                                }}>
                                  {parseWhatsAppFormat(log.message)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
