"use client";
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { getMessages, addMessage, type Message, type InviteColors, type InviteFonts } from "@/lib/invitations";
import SectionTitle from "./SectionTitle";

interface GuestbookProps {
  invitationId: string;
  colors: InviteColors;
  fonts: InviteFonts;
  predefinedAuthor?: string;
  title?: string;
  isPaid?: boolean;
  guestId?: string;
}

/** Returns a relative time string like "há 2 horas" */
function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "agora mesmo";
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  return new Date(dateStr).toLocaleDateString("pt-PT", { day: "numeric", month: "short" });
}

const MAX_CONTENT = 500;

export default function Guestbook({ invitationId, colors, fonts, predefinedAuthor, title = "Felicitações", isPaid = true, guestId }: GuestbookProps) {
  const c = colors;
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const newMsgRef = useRef<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (predefinedAuthor) setAuthor(predefinedAuthor);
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
    if (!author || !content.trim()) return;
    setSending(true);
    setStatus(null);
    try {
      const m = await addMessage({ invitationId, author, content, guestId });
      if (m) {
        if (m.approved) {
          setMsgs(prev => [m, ...prev]);
          newMsgRef.current = m.id;
          // Auto-scroll to message list
          setTimeout(() => {
            listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }, 200);
          setStatus({ message: "Mensagem publicada com sucesso no mural!", type: 'success' });
        } else {
          setStatus({
            message: "Mensagem enviada! Aguarda aprovação dos noivos para ser exibida.",
            type: 'info'
          });
        }
        if (!predefinedAuthor) setAuthor("");
        setContent("");
      } else {
        setStatus({ message: "Ocorreu um erro ao enviar a sua mensagem. Por favor, tente novamente.", type: 'error' });
      }
    } catch {
      setStatus({ message: "Ocorreu um erro inesperado. Por favor, tente novamente.", type: 'error' });
    }
    setSending(false);
  };

  const inputBase: React.CSSProperties = {
    width: "100%",
    padding: "1rem",
    borderRadius: "1rem",
    border: `1px solid ${c.primary}20`,
    background: "transparent",
    color: c.text,
    outline: "none",
    fontFamily: `'${fonts.body}', sans-serif`,
    fontSize: "0.95rem",
    transition: "border-color 0.2s, box-shadow 0.2s",
    boxSizing: "border-box",
  };

  return (
    <section style={{ width: "100%", maxWidth: 700 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={c} fonts={fonts} />
      )}

      <form
        onSubmit={handleSubmit}
        style={{
          background: c.card,
          padding: "2rem",
          borderRadius: "2rem",
          border: `1px solid ${c.primary}15`,
          marginBottom: "3rem",
        }}
      >
        {/* Inline status banner */}
        <AnimatePresence>
          {status && (
            <motion.div
              key={status.message}
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                overflow: "hidden",
                marginBottom: "1.25rem",
              }}
            >
              <div
                style={{
                  padding: "0.9rem 1.25rem",
                  borderRadius: "1rem",
                  fontSize: "0.9rem",
                  lineHeight: 1.5,
                  fontWeight: 500,
                  background: status.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : status.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : `${c.primary}10`,
                  border: `1px solid ${status.type === 'success' ? 'rgba(34, 197, 94, 0.3)' : status.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : `${c.primary}30`}`,
                  color: status.type === 'success' ? '#22C55E' : status.type === 'error' ? '#EF4444' : c.primary,
                }}
              >
                {status.message}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <input
          type="text"
          placeholder="O vosso nome"
          value={author}
          onChange={e => setAuthor(e.target.value)}
          readOnly={!!predefinedAuthor || !isPaid}
          style={{
            ...inputBase,
            marginBottom: "1rem",
            opacity: (predefinedAuthor || !isPaid) ? 0.75 : 1,
            cursor: (predefinedAuthor || !isPaid) ? "not-allowed" : "text",
          }}
        />

        <div style={{ position: "relative" }}>
          <textarea
            placeholder="A vossa mensagem de carinho..."
            rows={3}
            value={content}
            onChange={e => setContent(e.target.value.slice(0, MAX_CONTENT))}
            readOnly={!isPaid}
            style={{
              ...inputBase,
              resize: "none",
              marginBottom: "0.4rem",
              paddingBottom: "2rem",
              opacity: !isPaid ? 0.75 : 1,
              cursor: !isPaid ? "not-allowed" : "text",
            }}
          />
          {/* Character counter */}
          <span
            style={{
              position: "absolute",
              bottom: "0.75rem",
              right: "1rem",
              fontSize: "0.72rem",
              fontWeight: 600,
              color: content.length >= MAX_CONTENT * 0.9 ? "rgba(239,68,68,0.8)" : c.muted,
              pointerEvents: "none",
              transition: "color 0.2s",
            }}
          >
            {content.length}/{MAX_CONTENT}
          </span>
        </div>

        <button
          type="submit"
          disabled={sending || !isPaid || !content.trim() || !author.trim()}
          style={{
            width: "100%",
            padding: "1rem",
            marginTop: "0.75rem",
            borderRadius: "999px",
            background: isPaid && content.trim() && author.trim() ? c.primary : `${c.primary}40`,
            color: "white",
            border: "none",
            fontWeight: 700,
            cursor: (sending || !isPaid || !content.trim() || !author.trim()) ? "not-allowed" : "pointer",
            opacity: isPaid ? 1 : 0.6,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            transition: "background 0.2s, opacity 0.2s",
          }}
        >
          {sending ? "A enviar..." : "Enviar Mensagem"}
        </button>
      </form>

      {/* Message list */}
      <div ref={listTopRef} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <AnimatePresence initial={false}>
          {msgs.filter(m => m.approved).map(m => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              style={{
                background: `${c.card}80`,
                padding: "1.5rem",
                borderRadius: "1.5rem",
                border: `1px solid ${c.primary}10`,
                borderLeft: m.id === newMsgRef.current ? `3px solid ${c.primary}` : `1px solid ${c.primary}10`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem", gap: "1rem" }}>
                <div style={{ fontWeight: 800, color: c.primary }}>{m.author}</div>
                {m.createdAt && (
                  <div style={{ fontSize: "0.72rem", color: c.muted, whiteSpace: "nowrap", flexShrink: 0 }}>
                    {relativeTime(m.createdAt)}
                  </div>
                )}
              </div>
              <div style={{ lineHeight: 1.65, color: c.text }}>{m.content}</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

