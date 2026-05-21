"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  Heart, ArrowLeft, Check, Loader2, BookOpen, Trash2, Shield, Eye, Clock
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

  const handleDeleteMessage = async (mId: string) => {
    if (confirm("Eliminar esta mensagem permanentemente?")) {
      const ok = await deleteMessage(mId);
      if (ok) {
        setMessages(prev => prev.filter(msg => msg.id !== mId));
      }
    }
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
            <div className="brand hide-mobile">
              <div className="brand-icon"><BookOpen size={16} color="white" /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>Gestão do Mural</span>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <Link href={`/invite/${id}`} target="_blank" className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}>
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

          <div style={{ display: "grid", gap: "1.25rem" }}>
            {messages.map(m => (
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
    </div>
  );
}
