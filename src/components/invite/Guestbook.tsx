"use client";
import React, { useState, useEffect } from 'react';
import { getMessages, addMessage, type Message } from "@/lib/invitations";
import SectionTitle from "./SectionTitle";

interface GuestbookProps {
  invitationId: string;
  colors: any;
  fonts: any;
  predefinedAuthor?: string;
  title?: string;
  isPaid?: boolean;
}

export default function Guestbook({ invitationId, colors, fonts, predefinedAuthor, title = "Felicitações", isPaid = true }: GuestbookProps) {
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  useEffect(() => {
    if (predefinedAuthor) {
      setAuthor(predefinedAuthor);
    }
  }, [predefinedAuthor]);

  useEffect(() => {
    async function load() {
      const messages = await getMessages(invitationId);
      setMsgs(messages);
    }
    load();
  }, [invitationId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPaid) return;
    if (!author || !content) return;
    setSending(true);
    setStatus(null);
    try {
      const m = await addMessage({ invitationId, author, content });
      if (m) {
        if (m.approved) {
          setMsgs(prev => [m, ...prev]);
          setStatus({
            message: "Mensagem publicada com sucesso no mural!",
            type: 'success'
          });
        } else {
          setStatus({
            message: "Mensagem enviada com sucesso! A sua mensagem requer aprovação dos noivos para ser exibida no mural.",
            type: 'info'
          });
        }
        if (!predefinedAuthor) setAuthor(""); 
        setContent("");
      } else {
        setStatus({
          message: "Ocorreu um erro ao enviar a sua mensagem. Por favor, tente novamente.",
          type: 'error'
        });
      }
    } catch {
      setStatus({
        message: "Ocorreu um erro inesperado. Por favor, tente novamente.",
        type: 'error'
      });
    }
    setSending(false);
  };

  return (
    <section style={{ width: "100%", maxWidth: 700 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={colors} fonts={fonts} />
      )}
      <form onSubmit={handleSubmit} style={{ background: colors.card, padding: "2rem", borderRadius: "2rem", border: `1px solid ${colors.primary}15`, marginBottom: "3rem" }}>
        {status && (
          <div style={{
            padding: "1rem 1.25rem",
            borderRadius: "1rem",
            marginBottom: "1.5rem",
            fontSize: "0.9rem",
            lineHeight: 1.5,
            textAlign: "left",
            fontWeight: 500,
            background: status.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : status.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : `${colors.primary}10`,
            border: `1px solid ${status.type === 'success' ? 'rgba(34, 197, 94, 0.3)' : status.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : `${colors.primary}30`}`,
            color: status.type === 'success' ? '#22C55E' : status.type === 'error' ? '#EF4444' : colors.primary,
          }}>
            {status.message}
          </div>
        )}
        <input 
          type="text" 
          placeholder="O vosso nome" 
          value={author} 
          onChange={e => setAuthor(e.target.value)} 
          readOnly={!!predefinedAuthor || !isPaid}
          style={{ 
            width: "100%", padding: "1rem", borderRadius: "1rem", 
            border: `1px solid ${colors.primary}20`, background: (predefinedAuthor || !isPaid) ? `${colors.primary}05` : "transparent", 
            color: colors.text, marginBottom: "1rem", outline: "none",
            opacity: (predefinedAuthor || !isPaid) ? 0.8 : 1,
            cursor: (predefinedAuthor || !isPaid) ? "not-allowed" : "text"
          }} 
        />
        <textarea 
          placeholder="A vossa mensagem de carinho..." 
          rows={3} 
          value={content} 
          onChange={e => setContent(e.target.value)} 
          readOnly={!isPaid}
          style={{ 
            width: "100%", padding: "1rem", borderRadius: "1rem", 
            border: `1px solid ${colors.primary}20`, background: !isPaid ? `${colors.primary}05` : "transparent", 
            color: colors.text, marginBottom: "1.5rem", outline: "none", resize: "none",
            opacity: !isPaid ? 0.8 : 1,
            cursor: !isPaid ? "not-allowed" : "text"
          }} 
        />
        <button 
          type="submit" 
          disabled={sending || !isPaid} 
          style={{ 
            width: "100%", padding: "1rem", borderRadius: "999px", 
            background: isPaid ? colors.primary : `${colors.primary}40`, 
            color: "white", border: "none", fontWeight: 700, 
            cursor: (sending || !isPaid) ? "not-allowed" : "pointer",
            opacity: isPaid ? 1 : 0.6
          }}
        >
          {isPaid ? "Enviar Mensagem" : "Mural Indisponível (Pagamento Pendente)"}
        </button>
      </form>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {msgs.filter(m => m.approved).map(m => (
          <div key={m.id} style={{ background: `${colors.card}80`, padding: "1.5rem", borderRadius: "1.5rem", border: `1px solid ${colors.primary}10` }}>
            <div style={{ fontWeight: 800, color: colors.primary, marginBottom: "0.5rem" }}>{m.author}</div>
            <div style={{ lineHeight: 1.6 }}>{m.content}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
