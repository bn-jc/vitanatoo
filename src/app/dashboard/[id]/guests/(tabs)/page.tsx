"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Users, Search, Download, Upload, UserPlus, Eye, Check, Copy, Trash2, X, Loader2, Calendar, Phone, User, ExternalLink, Plus,
  Heart, ArrowLeft
} from "lucide-react";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { useGuestContext } from "./layout";
import { useToast } from "@/components/ui/Toast";
import * as XLSX from "xlsx";
import { saveGuest, deleteGuest, saveTable, logWhatsAppShare, getMessagePreview, openWhatsAppShare, type Guest } from "@/lib/invitations";
import Portal from "@/components/ui/Portal";
import { generateSlugPath } from "@/lib/slug";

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
    loadLogs,
    waTemplate,
    togglePublish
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

  const validateMZPhoneClient = (phone: string) => {
    let clean = phone.replace(/\D/g, "");
    if (clean.length === 0) return null;

    if (clean.startsWith("258") && clean.length === 12) {
      clean = clean.slice(3);
    }

    const prefixes = ["82", "83", "84", "85", "86", "87"];
    const hasValidPrefix = prefixes.some(p => clean.startsWith(p));

    if (clean.length !== 9 || !hasValidPrefix) {
      return "Telemóvel inválido. Apenas são permitidos números moçambicanos válidos das redes Vodacom (84/85), TMCel (82/83) ou Movitel (86/87).";
    }

    return null;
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
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile" style={{ textDecoration: "none" }}>
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
          </div>
          
          <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
            Lista de Convidados
          </h2>

          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              type="button"
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/invite/${inv.id}`, "_blank")}>
              <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
            <button
              type="button"
              className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
              onClick={togglePublish}>
              {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: 1000 }}>
        
        {/* RSVP Report Summary Cards */}
        <div className="guests-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
          {[
            { label: "Total Convidados", value: guests.reduce((a, g) => a + g.count, 0), color: "hsl(var(--fg))", filter: "ALL" },
            { label: "Confirmados", value: guests.filter(g => g.status === "CONFIRMED").reduce((a, g) => a + g.count, 0), color: "hsl(145 60% 50%)", filter: "CONFIRMED" },
            { label: "Pendentes", value: guests.filter(g => g.status === "PENDING").reduce((a, g) => a + g.count, 0), color: "hsl(45 90% 55%)", filter: "PENDING" },
            { label: "Recusados", value: guests.filter(g => g.status === "DECLINED").reduce((a, g) => a + g.count, 0), color: "hsl(0 80% 60%)", filter: "DECLINED" },
          ].map((s, idx) => {
            const isActive = statusFilter === s.filter;
            return (
              <div
                key={idx}
                onClick={() => {
                  setFilterLoading(true);
                  setStatusFilter(s.filter);
                  setTimeout(() => setFilterLoading(false), 300);
                }}
                style={{
                  cursor: "pointer",
                  border: isActive ? `1.5px solid ${s.color}` : undefined,
                  boxShadow: isActive ? `0 0 15px ${s.color}/0.12` : undefined
                }}
                className="stat-card hover-scale"
              >
                <div className="stat-label">{s.label}</div>
                <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
              </div>
            );
          })}
        </div>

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
                            {g.count > 1 && (
                              <span style={{ background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", fontSize: "0.7rem", padding: "0.15rem 0.5rem", borderRadius: "999px", fontWeight: 700 }} title={`Grupo de ${g.count} pessoas`}>👥 ×{g.count}</span>
                            )}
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
                            {g.count > 1 && (
                              <span style={{ background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", fontSize: "0.7rem", padding: "0.15rem 0.4rem", borderRadius: "999px", fontWeight: 700 }}>👥 ×{g.count}</span>
                            )}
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
        <Portal>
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
              zIndex: 300, 
              padding: "2rem 1rem",
              overflowY: "auto"
            }}
          >
            <div className="auth-card modal-container anim-up" style={{ 
              width: "100%", 
              maxWidth: 460, 
              boxSizing: "border-box",
              background: "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
              border: "1px solid hsl(var(--border))",
              boxShadow: "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
              padding: "2rem",
              margin: "2rem auto"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                <h2 style={{ fontSize: "1.4rem", fontWeight: 700, fontFamily: "var(--serif)" }}>
                  {guestForm.count > 1 ? "Novo Grupo/Família 👥" : "Novo Convidado 👤"}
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
            </div>
          </div>
        </Portal>
      )}

      {/* Bulk Import Preview Modal */}
      {importPreview && importPreview.show && (
        <Portal>
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !importing) {
                setImportPreview(null);
              }
            }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.8)",
              backdropFilter: "blur(16px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 350,
              padding: "2rem 1rem",
              overflowY: "auto"
            }}
          >
            <div className="auth-card modal-container anim-up" style={{
              width: "100%",
              maxWidth: 650,
              background: "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
              border: "1px solid hsl(var(--border))",
              boxShadow: "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
              borderRadius: "2rem",
              padding: "2.5rem",
              display: "flex",
              flexDirection: "column",
              maxHeight: "90vh"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                <div>
                  <h2 style={{ fontSize: "1.4rem", fontWeight: 700, fontFamily: "var(--serif)", margin: 0 }}>
                    Pré-visualização da Importação
                  </h2>
                  <p style={{ color: "hsl(var(--fg2))", fontSize: "0.82rem", margin: "0.25rem 0 0 0" }}>
                    Ficheiro: <strong>{importPreview.fileName}</strong> ({importPreview.guests.length} convidados detectados)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={importing}
                  onClick={() => setImportPreview(null)}
                  className="btn btn-ghost"
                  style={{
                    padding: "0.4rem",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "2.25rem",
                    height: "2.25rem",
                    opacity: importing ? 0.5 : 1
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Validation Errors callout */}
              {importPreview.errors.length > 0 && (
                <div style={{
                  background: "hsl(0 80% 50% / 0.08)",
                  border: "1px solid hsl(0 80% 50% / 0.2)",
                  borderRadius: "1rem",
                  padding: "1rem 1.25rem",
                  marginBottom: "1.5rem",
                  color: "hsl(0 80% 60%)",
                  fontSize: "0.85rem",
                  maxHeight: "150px",
                  overflowY: "auto"
                }}>
                  <strong style={{ display: "block", marginBottom: "0.5rem" }}>Não é possível importar a lista devido aos seguintes erros:</strong>
                  <ul style={{ margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                    {importPreview.errors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Preview table */}
              <div style={{ flex: 1, overflowY: "auto", minHeight: "150px", border: "1px solid hsl(var(--border))", borderRadius: "1rem", background: "hsl(var(--bg2)/0.5)", marginBottom: "1.5rem" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem", textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "hsl(var(--card2))", borderBottom: "1px solid hsl(var(--border))", position: "sticky", top: 0 }}>
                      <th style={{ padding: "0.75rem 1rem", fontWeight: 700, color: "hsl(var(--fg2))" }}>Nome</th>
                      <th style={{ padding: "0.75rem 1rem", fontWeight: 700, color: "hsl(var(--fg2))" }}>Telemóvel</th>
                      <th style={{ padding: "0.75rem 1rem", fontWeight: 700, color: "hsl(var(--fg2))", width: "70px" }}>Pax</th>
                      <th style={{ padding: "0.75rem 1rem", fontWeight: 700, color: "hsl(var(--fg2))" }}>Mesa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {importPreview.guests.map((g, idx) => (
                      <tr key={idx} style={{ borderBottom: "1px solid hsl(var(--border)/0.5)" }}>
                        <td style={{ padding: "0.75rem 1rem", fontWeight: 600 }}>{g.name}</td>
                        <td style={{ padding: "0.75rem 1rem", color: "hsl(var(--fg2))" }}>{g.phone || "—"}</td>
                        <td style={{ padding: "0.75rem 1rem" }}>
                          <span style={{ padding: "0.15rem 0.5rem", borderRadius: "0.5rem", background: "hsl(var(--card2))", fontWeight: 700 }}>{g.count}</span>
                        </td>
                        <td style={{ padding: "0.75rem 1rem", color: "hsl(var(--p))", fontWeight: 600 }}>{g.tableName || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "flex", gap: "1rem", marginTop: "auto" }}>
                <button
                  type="button"
                  disabled={importing}
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  onClick={() => setImportPreview(null)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={importing || importPreview.errors.length > 0}
                  className="btn btn-primary"
                  style={{
                    flex: 1,
                    color: "white",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                    opacity: (importing || importPreview.errors.length > 0) ? 0.5 : 1,
                    cursor: (importing || importPreview.errors.length > 0) ? "not-allowed" : "pointer"
                  }}
                  onClick={handleConfirmImport}
                >
                  {importing ? (
                    <>
                      <Loader2 className="spin" size={16} />
                      <span>A importar...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={16} />
                      <span>Confirmar e Importar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </Portal>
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
      </main>
    </div>
  );
}
