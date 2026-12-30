"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  Loader2, BookOpen, Trash2, Shield, Eye, Clock, Search, Check
} from "lucide-react";
import { getInvitation, getMessages, updateMessage, deleteMessage, approveMessages, type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import { namesLine } from "@/lib/names-line";
import { normalizeSearch } from "@/hooks/guests/useGuestFilters";
import ThemeToggle from "@/components/ui/ThemeToggle";
import InvitationHeader from "@/components/dashboard/InvitationNav";
import ConfirmModal, { type ConfirmModalState } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/Toast";

import { getCurrentUser } from "@/lib/users";

export default function MessageManagementPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [inv, setInv] = useState<Invitation | null>(null);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  // Opens on whatever is waiting for approval, when there's anything.
  const [filter, setFilter] = useState<"PENDING" | "VISIBLE" | "ALL">("ALL");
  const [approvingAll, setApprovingAll] = useState(false);
  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const { success, error } = useToast();

  const pending = messages.filter(m => !m.approved);
  // A shared mural (Invitation.shareGuestbook) lists the messages of every
  // invitation it's shared with, each labelled with the one it was written on.
  const sharedFrom = [...new Set(messages.map(m => m.invitationTitle).filter((t): t is string => !!t))];
  // Without approval, a message that isn't showing is one the couple hid
  // (or, on a shared mural, one waiting on an invitation that does ask).
  const moderated = inv?.requireMessageModeration !== false || sharedFrom.length > 1;
  const q = normalizeSearch(searchTerm);
  const filteredMessages = messages
    .filter(m => filter === "ALL" || (filter === "PENDING" ? !m.approved : m.approved))
    .filter(m => !q || normalizeSearch(m.author).includes(q) || normalizeSearch(m.content).includes(q))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleApproveAll = async () => {
    const ids = pending.map(m => m.id);
    if (ids.length === 0) return;
    setApprovingAll(true);
    try {
      const n = await approveMessages(id as string, ids);
      setMessages(prev => prev.map(m => (ids.includes(m.id) ? { ...m, approved: true } : m)));
      setFilter("ALL");
      success(n === 1 ? "1 mensagem aprovada — já aparece no convite." : `${n} mensagens aprovadas — já aparecem no convite.`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível aprovar as mensagens.");
    } finally {
      setApprovingAll(false);
    }
  };

  useEffect(() => {
    async function load() {
      if (!id) return;
      // In parallel, not one after another (see the overview page).
      const [user, data, msgs] = await Promise.all([
        getCurrentUser(), getInvitation(id as string), getMessages(id as string),
      ]);
      if (!user) {
        router.push("/login");
        return;
      }
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }
      setInv(data);
      setMessages(msgs);
      if (data.requireMessageModeration !== false && msgs.some(m => !m.approved)) setFilter("PENDING");
      setLoading(false);
    }
    load();
  }, [id, router]);

  const handleToggleApproval = async (m: GuestMessage) => {
    const updated = await updateMessage(m.id, { approved: !m.approved });
    if (updated) {
      setMessages(prev => prev.map(msg => msg.id === m.id ? updated : msg));
      success(updated.approved ? `A mensagem de ${m.author} já aparece no convite.` : `A mensagem de ${m.author} foi ocultada do convite.`);
    } else {
      error("Não foi possível atualizar a mensagem. Tente novamente.");
    }
  };

  const handleDeleteMessage = (mId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover mensagem",
      description: "Tem a certeza que deseja remover esta mensagem permanentemente?",
      confirmText: "Remover",
      onConfirm: async () => {
        const ok = await deleteMessage(mId);
        if (ok) {
          setMessages(prev => prev.filter(msg => msg.id !== mId));
          success("Mensagem removida.");
        } else {
          error("Não foi possível remover a mensagem. Tente novamente.");
        }
      }
    });
  };

  if (loading || !inv) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 768px) {
          .modal-container {
            padding: 1.5rem !important;
            border-radius: 1.5rem !important;
          }
          .message-moderation-card {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 1rem !important;
            padding: 1rem !important;
          }
          .mural-toolbar .btn { width: 100%; justify-content: center; }
          .message-moderation-actions {
            width: 100% !important;
            justify-content: flex-end !important;
          }
        }
      `}} />
      <div className="mesh-bg" />

      <InvitationHeader
        id={id as string}
        inv={inv}
        active="mural"
        actions={<>
          <ThemeToggle />
          <Link href={invitePreviewPath(inv ?? {})} target="_blank" className="btn btn-ghost btn-sm" aria-label="Ver o mural no convite" title="Ver o mural no convite">
            <Eye size={15} /> <span className="hide-mobile">Ver no convite</span>
          </Link>
        </>}
      />

      <main className="dash-main" style={{ maxWidth: "800px" }}>
        <div className="auth-card modal-container" style={{ maxWidth: "none", width: "100%", padding: "2.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "1rem" }}><Shield size={24} className="grad" /></div>
            <div>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700 }}>Mural de Felicitações</h2>
              <p style={{ color: "hsl(var(--fg2))" }}>
                {inv.requireMessageModeration === false
                  ? "As mensagens dos convidados aparecem logo no convite. Pode ocultar ou remover qualquer uma."
                  : "As mensagens dos convidados só aparecem no convite depois de as aprovar."}
                {sharedFrom.length > 1 && ` Este mural é partilhado: mostra as mensagens de ${namesLine(sharedFrom)}.`}
              </p>
            </div>
          </div>

          {messages.length > 0 && (
            <div className="mural-toolbar">
              <div className="history-filters no-scrollbar" role="group" aria-label="Filtrar mensagens">
                {([
                  { id: "PENDING", label: moderated ? "Por aprovar" : "Ocultas", count: pending.length },
                  { id: "VISIBLE", label: "Visíveis", count: messages.length - pending.length },
                  { id: "ALL", label: "Todas", count: messages.length },
                ] as const).map(f => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={filter === f.id}
                    className={`history-chip${filter === f.id ? " active" : ""}${f.id === "PENDING" && moderated && f.count > 0 ? " urgent" : ""}`}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label} <span className="history-chip-count">{f.count}</span>
                  </button>
                ))}
              </div>
              {moderated && pending.length > 0 && (filter === "PENDING" || filter === "ALL") && (
                <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} onClick={handleApproveAll} disabled={approvingAll}>
                  {approvingAll ? <Loader2 className="spin" size={15} /> : <Check size={15} />} Aprovar todas ({pending.length})
                </button>
              )}
            </div>
          )}

          {/* Search Input Bar */}
          {messages.length > 0 && (
            <div style={{ position: "relative", marginBottom: "1.5rem", width: "100%" }}>
              <Search size={18} style={{ position: "absolute", left: "1.25rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} />
              <input
                type="text"
                aria-label="Procurar mensagens"
                placeholder="Procurar por autor ou conteúdo..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.85rem 1rem 0.85rem 3rem",
                  background: "hsl(var(--card2))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "999px",
                  color: "hsl(var(--fg))",
                  fontFamily: "var(--font)",
                  fontSize: "0.95rem",
                  outline: "none",
                  boxSizing: "border-box"
                }}
              />
            </div>
          )}

          <div style={{ display: "grid", gap: "1.25rem" }}>
            {filteredMessages.map(m => (
              <div key={m.id} className="message-moderation-card" style={{ 
                padding: "1.5rem", borderRadius: "1.5rem", background: "hsl(var(--card2))", 
                border: `1px solid ${m.approved ? 'hsl(var(--p)/30)' : 'hsl(var(--border))'}`, 
                display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1.5rem",
                boxShadow: m.approved ? "0 10px 30px rgba(0,0,0,0.05)" : "none",
                transition: "all 0.3s ease"
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.5rem 0.75rem", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: 800, fontSize: "1.1rem" }}>{m.author}</span>
                    {!m.approved && <span style={{ fontSize: "0.75rem", padding: "0.2rem 0.6rem", borderRadius: "99px", background: "hsl(45 90% 50%)", color: "black", fontWeight: 800, textTransform: "uppercase" }}>{moderated ? "Por aprovar" : "Oculta"}</span>}
                    {m.approved && <span style={{ fontSize: "0.75rem", padding: "0.2rem 0.6rem", borderRadius: "99px", background: "hsl(var(--ok-fill))", color: "white", fontWeight: 800, textTransform: "uppercase" }}>Visível</span>}
                    {sharedFrom.length > 1 && m.invitationTitle && <span style={{ fontSize: "0.75rem", padding: "0.2rem 0.6rem", borderRadius: "99px", border: "1px solid hsl(var(--border))", color: "hsl(var(--fg2))", fontWeight: 700 }}>{m.invitationTitle}</span>}
                  </div>
                  <p style={{ color: "hsl(var(--fg))", lineHeight: 1.6, fontSize: "1rem" }}>{m.content}</p>
                  <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Clock size={12} /> {new Date(m.createdAt).toLocaleString('pt-PT')}
                  </div>
                </div>
                <div className="message-moderation-actions" style={{ display: "flex", gap: "0.5rem" }}>
                  <button 
                    className={`btn ${m.approved ? 'btn-ghost' : 'btn-primary'}`} 
                    style={{ padding: "0.6rem 1.25rem", fontSize: "0.85rem", color: m.approved ? undefined : "white", borderRadius: "99px" }}
                    onClick={() => handleToggleApproval(m)}
                  >
                    {m.approved ? "Ocultar" : moderated ? "Aprovar" : "Mostrar"}
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    style={{ padding: "0.5rem", color: "hsl(var(--error))", borderRadius: "50%", width: "2.75rem", height: "2.75rem" }}
                    onClick={() => handleDeleteMessage(m.id)}
                    aria-label={`Remover a mensagem de ${m.author}`}
                    title="Remover mensagem"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
            
            {messages.length > 0 && filteredMessages.length === 0 && !q && (
              <div style={{ padding: "3rem 2rem", textAlign: "center", color: "hsl(var(--fg2))", background: "hsl(var(--bg2))", border: "2px dashed hsl(var(--border))", borderRadius: "2rem" }}>
                <p style={{ margin: 0 }}>{filter === "PENDING" ? moderated ? "Nenhuma mensagem à espera de aprovação. ✅" : "Nenhuma mensagem oculta." : "Ainda nenhuma mensagem visível no convite."}</p>
              </div>
            )}

            {messages.length > 0 && filteredMessages.length === 0 && !!q && (
              <div style={{ padding: "4rem 2rem", textAlign: "center", color: "hsl(var(--fg2))", background: "hsl(var(--bg2))", border: "2px dashed hsl(var(--border))", borderRadius: "2rem" }}>
                <Search size={36} style={{ opacity: 0.4, marginBottom: "1rem", color: "hsl(var(--p))" }} />
                <h3 style={{ fontWeight: 700, fontSize: "1.25rem", color: "hsl(var(--fg))", marginBottom: "0.5rem" }}>Sem resultados</h3>
                <p>Nenhuma mensagem corresponde à sua pesquisa &quot;{searchTerm}&quot;.</p>
              </div>
            )}
            
            {messages.length === 0 && (
              <div style={{ padding: "6rem 2rem", textAlign: "center", color: "hsl(var(--fg2))", background: "hsl(var(--bg2))", border: "2px dashed hsl(var(--border))", borderRadius: "2rem" }}>
                <div style={{ width: 80, height: 80, borderRadius: "50%", background: "hsl(var(--border))", color: "hsl(var(--fg2))", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem", opacity: 0.5 }}>
                  <BookOpen size={40} />
                </div>
                <h3 style={{ fontWeight: 700, fontSize: "1.25rem", color: "hsl(var(--fg))", marginBottom: "0.5rem" }}>Ainda não há mensagens</h3>
                <p>Quando os seus convidados deixarem mensagens no mural, elas aparecerão aqui para moderação.</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Dynamic confirmation modal */}
      <ConfirmModal confirmModal={confirmModal} onCancel={() => setConfirmModal(null)} />
    </div>
  );
}
