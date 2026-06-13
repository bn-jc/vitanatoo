"use client";
import React, { useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, Trash2, Phone, Loader2, Save,
  Send, MessageSquare, Clock, User, ExternalLink, ShieldAlert, Eye
} from "lucide-react";
import {
  getInvitation, saveGuest, deleteGuest, getTables,
  getSentMessages, logWhatsAppShare, getGuest,
  type Invitation, type Guest, type Table, type SentMessage
} from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import ThemeToggle from "@/components/ui/ThemeToggle";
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
      const subParts = part.split(/~(.*?)~/g);
      return subParts.map((sub, idx) => idx % 2 === 1 ? <span key={`s-${idx}`} style={{ textDecoration: "line-through", opacity: 0.6 }}>{sub}</span> : sub);
    });

    return <div key={lineIdx}>{parts}</div>;
  });
};

export default function EditGuestPage() {
  const router = useRouter();
  const { id, guestId } = useParams<{ id: string; guestId: string }>();
  const { success, error } = useToast();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guest, setGuest] = useState<Guest | null>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [sharedGuestIds, setSharedGuestIds] = useState<string[]>([]);
  
  // Form states
  const [guestForm, setGuestForm] = useState({ name: "", phone: "", count: 1, tableId: "", message: "" });
  const [savingDetails, setSavingDetails] = useState(false);
  
  // MessageComposer states
  const [modalTemplateType, setModalTemplateType] = useState<'invite' | 'nudge' | 'info'>('invite');

  // Template states
  const [waTemplate, setWaTemplate] = useState("Olá *{{nome}}*! Temos o prazer de vos convidar para o nosso casamento. Por favor confirmem a vossa presença através do link personalizado: {{link}}");
  const [nudgeTemplate, setNudgeTemplate] = useState("Olá *{{nome}}*! Só para lembrar que o prazo para confirmar a presença no nosso casamento está a terminar. Confirma o RSVP no link: {{link}}");
  const [infoTemplate, setInfoTemplate] = useState("Olá *{{nome}}*! Obrigado por confirmares a tua presença no nosso casamento. Acede ao link para ver o mapa de mesas e outras novidades: {{link}}");

  // Confirmation Modal state
  const [customMessage, setCustomMessage] = useState("");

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

  // Sync customMessage with rendered template whenever template type or guest fields update
  useEffect(() => {
    if (inv && guest) {
      setCustomMessage(getModalMessagePreview(modalTemplateType));
    }
  }, [modalTemplateType, guestForm.name, guestForm.phone, inv]);

  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>(null);

  // Load Templates & local storage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vitanatoo_wa_template");
      if (saved) setWaTemplate(saved);

      const savedNudge = localStorage.getItem("vitanatoo_wa_nudge_template");
      if (savedNudge) setNudgeTemplate(savedNudge);

      const savedInfo = localStorage.getItem("vitanatoo_wa_info_template");
      if (savedInfo) setInfoTemplate(savedInfo);

      const savedShared = localStorage.getItem(`vitanatoo_shared_guests_${id}`);
      if (savedShared) {
        try {
          setSharedGuestIds(JSON.parse(savedShared));
        } catch (e) {
          console.error("Error parsing shared guest list", e);
        }
      }
    }
  }, [id]);

  // Load Data
  const loadLogs = async () => {
    if (!id) return;
    setLoadingLogs(true);
    try {
      const logs = await getSentMessages(id);
      setSentMessages(logs);
    } catch (e) {
      console.error("Error fetching logs", e);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    async function loadData() {
      if (!id || !guestId) return;
      try {
        const [invitationData, guestData, tablesData] = await Promise.all([
          getInvitation(id),
          getGuest(guestId),
          getTables(id)
        ]);

        if (!invitationData || !guestData) {
          error("Não foi possível carregar as informações.");
          router.push(`/dashboard/${id}/guests`);
          return;
        }

        setInv(invitationData);
        setGuest(guestData);
        setTables(tablesData);
        setGuestForm({
          name: guestData.name,
          phone: guestData.phone || "",
          count: guestData.count,
          tableId: guestData.tableId || "",
          message: guestData.message || ""
        });
        
        await loadLogs();
      } catch (err) {
        console.error("Error loading edit guest page data", err);
        error("Erro ao carregar dados do convidado.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, guestId]);

  const markAsShared = (gId: string) => {
    setSharedGuestIds(prev => {
      const next = prev.includes(gId) ? prev : [...prev, gId];
      if (typeof window !== "undefined") {
        localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(next));
      }
      return next;
    });
  };

  const getModalMessagePreview = (type: 'invite' | 'nudge' | 'info') => {
    const template = type === 'invite' ? waTemplate : type === 'nudge' ? nudgeTemplate : infoTemplate;
    const bride = inv?.brideName || "";
    const groom = inv?.groomName || "";
    const guestName = guestForm.name || "";
    const path = generateSlugPath(bride, groom, guestName, guestId || "");
    const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    return template.replace(/\{\{nome\}\}/g, guestName).replace(/\{\{link\}\}/g, url);
  };

  const handleModalSendWhatsApp = () => {
    if (!guest) return;
    const message = customMessage;

    const encodedText = encodeURIComponent(message);
    let cleanPhone = guestForm.phone ? guestForm.phone.replace(/\D/g, "") : "";

    if (cleanPhone.length === 9 && cleanPhone.startsWith("8")) {
      cleanPhone = "258" + cleanPhone;
    }

    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;

    window.open(waUrl, "_blank");
    markAsShared(guestId);

    logWhatsAppShare(guestId, message)
      .then(() => {
        loadLogs();
      })
      .catch(err => console.error("Error logging whatsapp share", err));

    setTimeout(() => {
      success(`Mensagem enviada para ${guestForm.name}!`);
    }, 100);
  };



  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim()) return;
    setSavingDetails(true);

    try {
      const updatedGuest: any = {
        ...guest,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        tableId: guestForm.tableId || null,
        message: guestForm.message || null
      };

      const saved = await saveGuest(updatedGuest);
      if (saved) {
        setGuest(saved);
        success("Convidado atualizado!");
      } else {
        error("Erro ao salvar alterações.");
      }
    } catch (err) {
      console.error(err);
      error("Erro ao atualizar convidado.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleDelete = () => {
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(guestId);
        if (ok) {
          success("Convidado removido.");
          router.push(`/dashboard/${id}/guests`);
        } else {
          error("Erro ao remover convidado.");
        }
      }
    });
  };

  if (loading || !inv || !guest) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "hsl(var(--bg))" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  const guestLogs = sentMessages.filter(log => log.guestId === guestId);

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        @media (max-width: 768px) {
          .edit-guest-main {
            padding: 1rem 0.75rem !important;
          }
          .edit-guest-title-block {
            margin-bottom: 1.25rem !important;
          }
          .edit-guest-title-block h1 {
            font-size: 1.5rem !important;
          }
          .edit-guest-stats {
            grid-template-columns: 1fr !important;
            gap: 0.75rem !important;
            margin-bottom: 1.25rem !important;
          }
          .edit-guest-grid {
            grid-template-columns: 1fr !important;
            gap: 1.25rem !important;
          }
          .edit-guest-card {
            padding: 1.25rem !important;
            border-radius: 1rem !important;
          }
          .template-pills-row {
            flex-wrap: wrap !important;
          }
          .template-pills-row button {
            padding: 0.5rem 0.25rem !important;
            font-size: 0.75rem !important;
          }
          .channel-pills-row button {
            padding: 0.5rem 0.25rem !important;
            font-size: 0.75rem !important;
          }
          .dash-header-inner {
            padding: 0 0.75rem !important;
          }
          .composer-grid {
            grid-template-columns: 1fr !important;
            gap: 1.5rem !important;
          }
          .desktop-preview-only {
            display: none !important;
          }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}/guests`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Voltar para a Lista</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <div className="brand hide-mobile">
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => {
                const bride = inv.brideName || "";
                const groom = inv.groomName || "";
                const path = generateSlugPath(bride, groom, guest.name, guest.id);
                window.open(path, "_blank");
              }}>
              <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="dash-main edit-guest-main" style={{ maxWidth: 1100, padding: "2rem 1.5rem", boxSizing: "border-box" }}>
        {/* Title block */}
        <div className="edit-guest-title-block" style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "2rem", fontWeight: 800, fontFamily: "var(--serif)", color: "hsl(var(--fg))", display: "flex", alignItems: "center", gap: "0.75rem", margin: "0 0 0.5rem" }}>
            <User size={28} style={{ color: "hsl(var(--p))" }} />
            Editar Convidado
          </h1>
          <p style={{ color: "hsl(var(--fg2)/0.7)", margin: 0 }}>
            Gerencie os detalhes e visualize o histórico de convites enviados a <strong>{guest.name}</strong>.
          </p>
        </div>

        {/* Stats Row */}
        {(() => {
          const rsvpConfig = getStatusConfig(guest.status);
          return (
            <div className="edit-guest-stats" style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "1.25rem",
              marginBottom: "2rem"
            }}>
              {/* Card 1: RSVP Status */}
              <div className="glass" style={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.25rem",
                padding: "1.25rem",
                display: "flex",
                alignItems: "center",
                gap: "1rem"
              }}>
                <div style={{
                  width: "3rem",
                  height: "3rem",
                  borderRadius: "1rem",
                  background: rsvpConfig.bg,
                  border: rsvpConfig.border,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}>
                  <User size={20} style={{ color: rsvpConfig.color }} />
                </div>
                <div>
                  <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2)/0.7)", marginBottom: "0.25rem" }}>
                    Status do RSVP
                  </div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: rsvpConfig.color }}>
                    {rsvpConfig.label}
                  </div>
                </div>
              </div>

              {/* Card 2: Views Counter */}
              <div className="glass" style={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.25rem",
                padding: "1.25rem",
                display: "flex",
                alignItems: "center",
                gap: "1rem"
              }}>
                <div style={{
                  width: "3rem",
                  height: "3rem",
                  borderRadius: "1rem",
                  background: guest.openedCount ? "hsl(var(--p)/0.1)" : "hsl(var(--fg2)/0.05)",
                  border: guest.openedCount ? "1px solid hsl(var(--p)/0.2)" : "1px solid hsl(var(--border))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}>
                  <Eye size={20} style={{ color: guest.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2)/0.6)" }} />
                </div>
                <div>
                  <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2)/0.7)", marginBottom: "0.25rem" }}>
                    Visualizações
                  </div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: guest.openedCount ? "hsl(var(--fg))" : "hsl(var(--fg2)/0.6)" }}>
                    {guest.openedCount ? `${guest.openedCount} ${guest.openedCount === 1 ? 'vez' : 'vezes'}` : "Não visualizou"}
                  </div>
                </div>
              </div>

              {/* Card 3: Messages Sent Counter */}
              <div className="glass" style={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "1.25rem",
                padding: "1.25rem",
                display: "flex",
                alignItems: "center",
                gap: "1rem"
              }}>
                <div style={{
                  width: "3rem",
                  height: "3rem",
                  borderRadius: "1rem",
                  background: guestLogs.length ? "hsl(200 80% 50%/0.1)" : "hsl(var(--fg2)/0.05)",
                  border: guestLogs.length ? "1px solid hsl(200 80% 50%/0.2)" : "1px solid hsl(var(--border))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}>
                  <MessageSquare size={20} style={{ color: guestLogs.length ? "hsl(200 80% 45%)" : "hsl(var(--fg2)/0.6)" }} />
                </div>
                <div>
                  <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2)/0.7)", marginBottom: "0.25rem" }}>
                    Mensagens Enviadas
                  </div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 800, color: guestLogs.length ? "hsl(var(--fg))" : "hsl(var(--fg2)/0.6)" }}>
                    {guestLogs.length ? `${guestLogs.length} ${guestLogs.length === 1 ? 'mensagem' : 'mensagens'}` : "Nenhuma enviada"}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Responsive Grid layout */}
        <div className="edit-guest-grid" style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "2rem",
          alignItems: "start"
        }}>
          {/* LEFT PANEL - GUEST DETAILS CARD */}
          <div className="glass edit-guest-card" style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "1.5rem",
            padding: "2rem",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)"
          }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1.5rem", color: "hsl(var(--fg))", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <User size={18} style={{ color: "hsl(var(--p))" }} />
              Detalhes do Convidado
            </h2>

            <form onSubmit={handleSaveDetails} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Nome do Convidado / Família</label>
                <input
                  type="text"
                  required
                  className="input"
                  placeholder="Ex: Família Silva"
                  value={guestForm.name}
                  onChange={e => setGuestForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="label">Telemóvel (Opcional)</label>
                <input
                  type="tel"
                  className="input"
                  placeholder="84 000 0000"
                  value={guestForm.phone}
                  onChange={e => setGuestForm(p => ({ ...p, phone: e.target.value }))}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="field">
                  <label className="label">Nº de Pessoas</label>
                  <input
                    type="number"
                    min="1"
                    className="input"
                    value={guestForm.count}
                    onChange={e => setGuestForm(p => ({ ...p, count: parseInt(e.target.value) || 1 }))}
                  />
                </div>
                <div className="field">
                  <label className="label">Mesa (Opcional)</label>
                  <select
                    className="input"
                    value={guestForm.tableId}
                    onChange={e => setGuestForm(p => ({ ...p, tableId: e.target.value }))}
                  >
                    <option value="">Sem Mesa</option>
                    {tables.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="label">Mensagem Personalizada do Convite (Opcional)</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ borderRadius: "1rem" }}
                  placeholder="Mensagem específica para este convidado. Deixe em branco para usar a mensagem padrão do convite."
                  value={guestForm.message}
                  onChange={e => setGuestForm(p => ({ ...p, message: e.target.value }))}
                />
              </div>

              <button
                type="submit"
                disabled={savingDetails}
                className="btn btn-primary"
                style={{ color: "white", marginTop: "1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
              >
                {savingDetails ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>A salvar...</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>Salvar Alterações</span>
                  </>
                )}
              </button>
            </form>

            {/* Danger Zone */}
            <div style={{
              marginTop: "2.5rem",
              paddingTop: "2rem",
              borderTop: "1px solid hsl(var(--border))"
            }}>
              <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "hsl(var(--error))", marginBottom: "0.5rem" }}>
                Zona de Perigo
              </h3>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2)/0.6)", marginBottom: "1rem" }}>
                Ao excluir este convidado, todas as informações associadas e logs serão removidos.
              </p>
              <button
                type="button"
                onClick={handleDelete}
                className="btn"
                style={{
                  background: "hsl(var(--error)/0.1)",
                  border: "1px solid hsl(var(--error)/0.2)",
                  color: "hsl(var(--error))",
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem"
                }}
              >
                <Trash2 size={16} />
                <span>Excluir Convidado</span>
              </button>
            </div>
          </div>

          {/* RIGHT PANEL - MESSAGES CARD */}
          <div className="glass edit-guest-card" style={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "1.5rem",
            padding: "2rem",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.02)"
          }}>
            <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1.5rem", color: "hsl(var(--fg))", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <MessageSquare size={18} style={{ color: "hsl(var(--p))" }} />
              Histórico de Mensagens
            </h2>

            {/* Histórico feed */}
            <div style={{ marginBottom: "2.5rem" }}>
              {loadingLogs ? (
                <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
                  <Loader2 size={24} className="spin" style={{ color: "hsl(var(--p))" }} />
                </div>
              ) : (() => {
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
                    maxHeight: "300px",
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
                          {/* Metadata row */}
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
                          {/* Message Bubble */}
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

            {/* Composer */}
            <div style={{ borderTop: "1px solid hsl(var(--border))", paddingTop: "2rem" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1.5rem", color: "hsl(var(--fg))", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Send size={18} style={{ color: "hsl(var(--p))" }} />
                Enviar Nova Mensagem
              </h2>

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
                  <ShieldAlert size={18} style={{ marginTop: "0.1rem", flexShrink: 0 }} />
                  <span>
                    Adicione um telemóvel no formulário ao lado para poder enviar mensagens diretas via WhatsApp ou SMS.
                  </span>
                </div>
              ) : (
                <div className="composer-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "2rem" }}>
                  {/* Left Column: Editor */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                    {/* Template Selector */}
                    <div className="field">
                      <label className="label" style={{ fontSize: "0.8rem" }}>Selecione o Modelo</label>
                      <div className="template-pills-row" style={{ display: "flex", gap: "0.5rem" }}>
                        {['invite', 'nudge', 'info'].map((t) => {
                          const label = t === 'invite' ? 'Convite' : t === 'nudge' ? 'Lembrete' : 'Mesa';
                          const emoji = t === 'invite' ? '📩' : t === 'nudge' ? '⏰' : '🎉';
                          const isSelected = modalTemplateType === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setModalTemplateType(t as any);
                              }}
                              style={{
                                flex: 1,
                                padding: "0.6rem 0.5rem",
                                borderRadius: "10px",
                                border: isSelected ? "1px solid hsl(var(--p))" : "1px solid hsl(var(--border))",
                                background: isSelected ? "hsl(var(--p)/0.08)" : "none",
                                color: isSelected ? "hsl(var(--p))" : "hsl(var(--fg2))",
                                fontSize: "0.82rem",
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.3rem",
                                transition: "all 0.2s"
                              }}
                            >
                              <span>{emoji} {label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Message Input Box */}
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

                    {/* Variables chip row */}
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
                            gap: "0.2rem",
                            transition: "all 0.15s"
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = "hsl(var(--p)/0.1)";
                            e.currentTarget.style.borderColor = "hsl(var(--p)/0.3)";
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = "hsl(var(--p)/0.05)";
                            e.currentTarget.style.borderColor = "hsl(var(--p)/0.2)";
                          }}
                        >
                          <span>➕</span>
                          <span>{v.label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Emojis row */}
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
                          onMouseEnter={e => e.currentTarget.style.background = "hsl(var(--fg)/0.04)"}
                          onMouseLeave={e => e.currentTarget.style.background = "hsl(var(--card))"}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {/* Send Button */}
                    <button
                      type="button"
                      onClick={handleModalSendWhatsApp}
                      className="btn btn-primary"
                      style={{ color: "white", width: "100%", padding: "0.8rem", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.9rem", fontWeight: 700, background: "#25D366", borderColor: "#25D366" }}
                    >
                      <Send size={15} />
                      <span>Enviar pelo WhatsApp</span>
                    </button>
                  </div>

                  {/* Right Column: WhatsApp Mockup Preview */}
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
                      {/* WA Header Bar */}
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
                      {/* Chat area with wallpaper pattern */}
                      <div style={{ 
                        padding: "1.25rem 0.85rem", 
                        minHeight: 130,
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
                          background: "#005c4b", // WA dark mode outgoing message
                          borderRadius: "0.6rem 0.6rem 0 0.6rem",
                          padding: "0.65rem 0.85rem",
                          maxWidth: "88%",
                          display: "inline-flex",
                          flexDirection: "column",
                          gap: "0.25rem",
                          position: "relative",
                          boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                        }}>
                          {/* Message bubble pointer tail */}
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

                      {/* Bottom Input Mockup */}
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
                          <span style={{ fontSize: "1.1rem", cursor: "default" }}>😊</span>
                          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#8696a0", opacity: 0.85 }}>Mensagem</span>
                          <span style={{ transform: "rotate(45deg)", fontSize: "1.05rem", cursor: "default" }}>📎</span>
                          <span style={{ fontSize: "1.1rem", cursor: "default" }}>📷</span>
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
          </div>
        </div>
      </main>

      {/* Confirmation modal */}
      {confirmModal && confirmModal.show && (
        <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="modal-container anim-up" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "2rem", padding: "2.5rem", maxWidth: 420, width: "100%", textAlign: "center" }}>
            <div style={{ width: "4rem", height: "4rem", borderRadius: "50%", background: "hsl(0 80% 60%/0.15)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
              <Trash2 size={24} color="hsl(0 80% 60%)" />
            </div>
            <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.75rem" }}>
              {confirmModal.title}
            </h3>
            <p style={{ color: "hsl(var(--fg2))", marginBottom: "2rem", lineHeight: 1.6 }}>
              {confirmModal.description}
            </p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConfirmModal(null)}>
                Cancelar
              </button>
              <button
                style={{ flex: 1, padding: "0.9rem", borderRadius: "999px", border: "none", cursor: "pointer", fontFamily: "var(--font)", fontWeight: 700, background: "hsl(0 80% 55%)", color: "white", transition: "opacity 0.2s" }}
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}>
                {confirmModal.confirmText || "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
