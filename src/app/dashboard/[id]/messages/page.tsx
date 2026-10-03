"use client";
import { invitePreviewPath } from "@/lib/preview-link";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Loader2, BookOpen, Trash2, Shield, Eye, Clock, Search
} from "lucide-react";
import { getInvitation, getMessages, updateMessage, deleteMessage, type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import ThemeToggle from "@/components/ui/ThemeToggle";

import { getCurrentUser } from "@/lib/users";

export default function MessageManagementPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [inv, setInv] = useState<Invitation | null>(null);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmModal, setConfirmModal] = useState<{
    show: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  const filteredMessages = messages.filter(m => 
    m.author.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      if (!id) return;
      const data = await getInvitation(id as string);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }
      setInv(data);
      const msgs = await getMessages(id as string);
      setMessages(msgs);
      setLoading(false);
    }
    load();
  }, [id, router]);

  const handleToggleApproval = async (m: GuestMessage) => {
    const updated = await updateMessage(m.id, { approved: !m.approved });
    if (updated) {
      setMessages(prev => prev.map(msg => msg.id === m.id ? updated : msg));
    }
  };

  const handleDeleteMessage = (mId: string) => {
    setConfirmModal({
      show: true,
      title: "Eliminar Mensagem",
      description: "Tem a certeza que deseja eliminar esta mensagem permanentemente?",
      onConfirm: async () => {
        const ok = await deleteMessage(mId);
        if (ok) {
          setMessages(prev => prev.filter(msg => msg.id !== mId));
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
          .message-moderation-actions {
            width: 100% !important;
            justify-content: flex-end !important;
          }
        }
      `}} />
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem" }}>
              <ArrowLeft size={15} /> Voltar
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile">
              <div className="brand-icon"><BookOpen size={16} color="white" /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>Gestão do Mural</span>
            </Link>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <Link href={invitePreviewPath(inv ?? {})} target="_blank" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
              <Eye size={15} /> <span className="hide-mobile">Prever Mural</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: "800px" }}>
        <div className="auth-card modal-container" style={{ maxWidth: "none", width: "100%", padding: "2.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "1rem" }}><Shield size={24} className="grad" /></div>
            <div>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700 }}>Moderação de Mensagens</h2>
              <p style={{ color: "hsl(var(--fg2))" }}>Reveja e aprove as mensagens de carinho dos seus convidados.</p>
            </div>
          </div>

          {/* Search Input Bar */}
          {messages.length > 0 && (
            <div style={{ position: "relative", marginBottom: "1.5rem", width: "100%" }}>
              <Search size={18} style={{ position: "absolute", left: "1.25rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} />
              <input
                type="text"
                placeholder="Pesquisar por autor ou conteúdo..."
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
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: 800, fontSize: "1.1rem" }}>{m.author}</span>
                    {!m.approved && <span style={{ fontSize: "0.65rem", padding: "0.2rem 0.6rem", borderRadius: "99px", background: "hsl(45 90% 50%)", color: "black", fontWeight: 800, textTransform: "uppercase" }}>Pendente</span>}
                    {m.approved && <span style={{ fontSize: "0.65rem", padding: "0.2rem 0.6rem", borderRadius: "99px", background: "hsl(145 60% 45%)", color: "white", fontWeight: 800, textTransform: "uppercase" }}>Visível</span>}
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
                    {m.approved ? "Ocultar" : "Aprovar"}
                  </button>
                  <button 
                    className="btn btn-ghost" 
                    style={{ padding: "0.5rem", color: "hsl(var(--error))", borderRadius: "50%", width: "2.75rem", height: "2.75rem" }}
                    onClick={() => handleDeleteMessage(m.id)}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
            
            {messages.length > 0 && filteredMessages.length === 0 && (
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
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
