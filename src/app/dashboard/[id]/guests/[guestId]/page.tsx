"use client";
import React, { useEffect, useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Check, Trash2, Loader2, Calendar, Phone, MessageSquare, User, Send, Users
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import {
  getGuest, saveGuest, deleteGuest, getTables, getInvitation,
  logWhatsAppShare, getMessagePreview, openSMSShare,
  logSentMessage, getSentMessages, type Guest, type Table, type SentMessage, type Invitation
} from "@/lib/invitations";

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

export default function EditGuestPage() {
  const router = useRouter();
  const { id, guestId } = useParams<{ id: string; guestId: string }>();
  const { success, error } = useToast();

  const [guest, setGuest] = useState<Guest | null>(null);
  const [inv, setInv] = useState<Invitation | null>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [sendingSMS, setSendingSMS] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Active sub-section tab inside details card
  const [activeTab, setActiveTab] = useState<'details' | 'composer' | 'history'>('details');

  // Form bindings
  const [guestForm, setGuestForm] = useState({ name: "", phone: "", count: 1, tableId: "", message: "" });
  const [customMessage, setCustomMessage] = useState("");
  const [modalTemplateType, setModalTemplateType] = useState<'invite' | 'nudge' | 'info'>('invite');

  // local template cache
  const [waTemplate, setWaTemplate] = useState("Olá *{{nome}}*! Temos o prazer de vos convidar para o nosso casamento. Por favor confirmem a vossa presença através do link personalizado: {{link}}");
  const [nudgeTemplate, setNudgeTemplate] = useState("Olá *{{nome}}*! Só para lembrar que o prazo para confirmar a presença no nosso casamento está a terminar. Confirma o RSVP no link: {{link}}");
  const [infoTemplate, setInfoTemplate] = useState("Olá *{{nome}}*! Obrigado por confirmares a tua presença no nosso casamento. Acede ao link para ver o mapa de mesas e outras novidades: {{link}}");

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

  // Fetch initial details
  useEffect(() => {
    async function loadData() {
      if (!id || !guestId) return;
      try {
        const [gData, tablesData, invData] = await Promise.all([
          getGuest(guestId),
          getTables(id),
          getInvitation(id)
        ]);

        if (!gData) {
          error("Convidado não encontrado.");
          router.push(`/dashboard/${id}/guests`);
          return;
        }

        setGuest(gData);
        setTables(tablesData);
        setInv(invData);
        setGuestForm({
          name: gData.name,
          phone: gData.phone || "",
          count: gData.count,
          tableId: gData.tableId || "",
          message: gData.message || ""
        });

        // Load templates from localStorage
        const saved = localStorage.getItem(`vitanatoo_wa_template_${id}`) || localStorage.getItem("vitanatoo_wa_template");
        if (saved) setWaTemplate(saved);

        const savedNudge = localStorage.getItem(`vitanatoo_wa_nudge_template_${id}`) || localStorage.getItem("vitanatoo_wa_nudge_template");
        if (savedNudge) setNudgeTemplate(savedNudge);

        const savedInfo = localStorage.getItem(`vitanatoo_wa_info_template_${id}`) || localStorage.getItem("vitanatoo_wa_info_template");
        if (savedInfo) setInfoTemplate(savedInfo);

        // Fetch logs
        setLoadingLogs(true);
        const logs = await getSentMessages(id);
        setSentMessages(logs);
        setLoadingLogs(false);
      } catch (e) {
        console.error("Error loading edit page", e);
        error("Erro ao carregar os dados.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id, guestId, router, error]);

  // Sync customMessage with rendered template when template type or guest fields change
  useEffect(() => {
    if (guest) {
      const template = modalTemplateType === 'invite' ? waTemplate : modalTemplateType === 'nudge' ? nudgeTemplate : infoTemplate;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCustomMessage(getMessagePreview(template, guestForm.name || "", guest.slug ?? "", typeof window !== "undefined" ? window.location.origin : "", inv?.slug ?? ""));
    }
  }, [modalTemplateType, guestForm.name, guestForm.phone, guest, inv, waTemplate, nudgeTemplate, infoTemplate, id]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestForm.name.trim() || !guest) return;
    setSavingDetails(true);

    try {
      const updatedGuest: Guest = {
        ...guest,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        tableId: guestForm.tableId || undefined,
        message: guestForm.message || undefined
      };

      const saved = await saveGuest(updatedGuest);
      if (saved) {
        setGuest(saved);
        success("Convidado atualizado com sucesso!");
      } else {
        error("Erro ao salvar alterações.");
      }
    } catch (err) {
      console.error(err);
      const errorMsg = err instanceof Error ? err.message : "Erro ao atualizar convidado.";
      error(errorMsg);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!guest) return;
    setDeleting(true);
    try {
      const ok = await deleteGuest(guest.id);
      if (ok) {
        success("Convidado removido com sucesso.");
        router.push(`/dashboard/${id}/guests`);
      } else {
        error("Erro ao remover o convidado.");
      }
    } catch (err) {
      console.error(err);
      const errorMsg = err instanceof Error ? err.message : "Erro ao remover convidado.";
      error(errorMsg);
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleSendWhatsApp = async () => {
    if (!guest) return;
    const message = customMessage;

    setSendingWhatsApp(true);
    const ok = await logWhatsAppShare(guest.id, message);
    setSendingWhatsApp(false);

    if (!ok) {
      error(`Erro ao enviar mensagem por WhatsApp para ${guestForm.name}.`);
      return;
    }

    // Mark as shared locally
    const savedShared = localStorage.getItem(`vitanatoo_shared_guests_${id}`);
    let sharedList: string[] = [];
    if (savedShared) {
      try { sharedList = JSON.parse(savedShared); } catch {}
    }
    if (!sharedList.includes(guest.id)) {
      sharedList.push(guest.id);
      localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(sharedList));
    }

    const logs = await getSentMessages(id);
    setSentMessages(logs);
    success(`Mensagem enviada para ${guestForm.name}!`);
  };

  const handleSendSMS = async () => {
    if (!guest) return;
    const message = customMessage;

    setSendingSMS(true);
    openSMSShare({ phone: guestForm.phone || "", message });

    // Mark as shared locally
    const savedShared = localStorage.getItem(`vitanatoo_shared_guests_${id}`);
    let sharedList: string[] = [];
    if (savedShared) {
      try { sharedList = JSON.parse(savedShared); } catch {}
    }
    if (!sharedList.includes(guest.id)) {
      sharedList.push(guest.id);
      localStorage.setItem(`vitanatoo_shared_guests_${id}`, JSON.stringify(sharedList));
    }

    const ok = await logSentMessage(guest.id, "SMS", message);
    setSendingSMS(false);

    if (ok) {
      const logs = await getSentMessages(id);
      setSentMessages(logs);
      success(`Mensagem de SMS aberta para ${guestForm.name}!`);
    } else {
      error("Erro ao registar o envio de SMS.");
    }
  };

  if (loading || !guest) {
    return (
      <div className="dash-main" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
        <Loader2 size={36} className="spin" style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="dash-main">
      <div style={{ maxWidth: activeTab === 'composer' ? 960 : 600, margin: "0 auto", width: "100%" }}>
        {/* Back navigation link */}
        <div style={{ marginBottom: "1.5rem" }}>
          <Link
            href={`/dashboard/${id}/guests`}
            className="btn btn-ghost"
            style={{ 
              display: "inline-flex", 
              alignItems: "center", 
              gap: "0.5rem", 
              padding: "0.5rem 1rem", 
              borderRadius: "999px",
              textDecoration: "none",
              fontSize: "0.85rem"
            }}
          >
            <ArrowLeft size={15} /> Voltar para Convidados
          </Link>
        </div>

        <div className="auth-card anim-up" style={{ 
          width: "100%", 
          boxSizing: "border-box",
          transition: "max-width 0.25s ease, background 0.3s ease, border-color 0.3s ease",
          background: "linear-gradient(135deg, hsl(var(--card)/0.9), hsl(var(--bg2)/0.9))",
          border: "1px solid hsl(var(--border))",
          boxShadow: "0 25px 60px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
          padding: "2rem",
          borderRadius: "1.5rem"
        }}>
          {/* Header Title */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h2 style={{ fontSize: "1.5rem", fontWeight: 700, fontFamily: "var(--serif)", margin: 0 }}>
              Editar Convidado
            </h2>
            {guest && (
              <span className="badge badge-primary" style={{ textTransform: "none", letterSpacing: "normal" }}>
                {guest.name}
              </span>
            )}
          </div>

          {/* Floating Pill Tabs */}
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
              const isSelected = activeTab === tab;
              const Icon = tab === 'details' ? User : tab === 'composer' ? MessageSquare : Calendar;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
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

          {/* Tab contents */}
          {activeTab === 'details' && (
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

              {/* Danger Zone */}
              {showDeleteConfirm ? (
                <div style={{
                  marginTop: "2rem",
                  padding: "1.25rem",
                  borderRadius: "1.25rem",
                  border: "1px dashed hsl(var(--error))",
                  background: "hsl(var(--error) / 0.05)",
                }}>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "hsl(var(--error))", marginBottom: "0.5rem" }}>
                    Confirmar Exclusão
                  </h3>
                  <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginBottom: "1rem", lineHeight: "1.4" }}>
                    Tem a certeza que deseja remover este convidado permanentemente? Esta acção não pode ser desfeita.
                  </p>
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleConfirmDelete}
                      className="btn"
                      style={{
                        background: "hsl(var(--error))",
                        color: "white",
                        flex: 1,
                        padding: "0.6rem",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        borderRadius: "999px"
                      }}
                    >
                      {deleting ? "Excluindo..." : "Sim, Excluir"}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setShowDeleteConfirm(false)}
                      className="btn btn-ghost"
                      style={{
                        flex: 1,
                        padding: "0.6rem",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        borderRadius: "999px"
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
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
                    onClick={() => setShowDeleteConfirm(true)}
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
                  >
                    <Trash2 size={15} />
                    <span>Excluir Convidado</span>
                  </button>
                </div>
              )}
            </form>
          )}

          {activeTab === 'composer' && (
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
                        disabled={sendingWhatsApp}
                        onClick={handleSendWhatsApp}
                        className="btn"
                        style={{ color: "white", width: "100%", padding: "0.8rem", borderRadius: "10px", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "0.9rem", fontWeight: 700, background: "#25D366", border: "none", cursor: "pointer" }}
                      >
                        {sendingWhatsApp ? <Loader2 className="spin" size={16} /> : <WhatsAppIcon size={16} />}
                        <span>Enviar pelo WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        disabled={sendingSMS}
                        onClick={handleSendSMS}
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
                          <span>😊</span>
                          <span style={{ flex: 1, color: "#8696a0", opacity: 0.85 }}>Mensagem</span>
                          <span style={{ transform: "rotate(45deg)", fontSize: "1.05rem" }}>📎</span>
                          <span>📷</span>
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

          {activeTab === 'history' && (
            <div>
              {(() => {
                const guestLogs = sentMessages.filter(log => log.guestId === guest.id);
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
                    maxHeight: "450px",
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
      </div>
    </div>
  );
}
