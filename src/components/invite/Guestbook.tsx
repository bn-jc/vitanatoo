"use client";
import React, { useId, useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { getMessages, addMessage, type Message, type InviteColors, type InviteFonts } from "@/lib/invitations";
import SectionTitle from "./SectionTitle";
import { formatRelativeTime } from "@/lib/date-utils";
import { scrollBehaviour } from "@/lib/scroll-behaviour";
import { readableOn } from "@/lib/contrast";
import { guestbookEmojis, moderationPendingMessage, type InvitationType } from "@/lib/invitation-types";

interface GuestbookProps {
  invitationId: string;
  colors: InviteColors;
  fonts: InviteFonts;
  predefinedAuthor?: string;
  title?: string;
  guestId?: string;
  /** Decides the emoji row and who "approves" in the pending notice. Defaults to a wedding. */
  invitationType?: InvitationType;
  /** Avatars in the invitation's own colour instead of one from each name (templates with a setup). */
  ownColours?: boolean;
}

/** Derive a deterministic hue from a string */
function nameToHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

/** Avatar initials bubble */
function Avatar({ name, size = 40, fill }: { name: string; size?: number; fill?: { background: string; color: string } }) {
  const initials = name
    .split(" ")
    .map(w => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const hue = nameToHue(name);
  return (
    <div
      className="guestbook-avatar"
      style={{
        width: size, height: size, borderRadius: "50%",
        background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 70% 60%))`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "white", fontWeight: 800, fontSize: size * 0.38,
        flexShrink: 0, letterSpacing: "0.05em",
        boxShadow: `0 4px 14px hsl(${hue} 65% 55% / 0.35)`,
        fontFamily: "system-ui, sans-serif",
        ...(fill ? { ...fill, boxShadow: "none" } : {}),
      }}
    >
      {initials || "?"}
    </div>
  );
}

/** Circular progress ring */
function CircularProgress({ value, max, size = 36, primary, track }: { value: number; max: number; size?: number; primary: string; track?: string }) {
  const pct = Math.min(value / max, 1);
  const radius = (size - 4) / 2;
  const circ = 2 * Math.PI * radius;
  const isNearLimit = value >= max * 0.85;
  const strokeColor = isNearLimit ? (value >= max ? "#EF4444" : "#F59E0B") : primary;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)", flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track ?? "rgba(0,0,0,0.08)"} strokeWidth={3.5} />
      <circle
        cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke={strokeColor} strokeWidth={3.5}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={circ * (1 - pct)}
        style={{ transition: "stroke-dashoffset 0.25s ease, stroke 0.2s" }}
      />
    </svg>
  );
}

const MAX_CONTENT = 500;
const PAGE_SIZE = 5;

export default function Guestbook({ invitationId, colors, fonts, predefinedAuthor, title = "Felicitações", guestId, invitationType = "wedding", ownColours = false }: GuestbookProps) {
  const c = colors;
  const fill = ownColours ? { background: c.primary, color: c.onFill ?? "#FFFFFF" } : undefined;
  // Small print: labels, dates, counts.
  const quiet = readableOn(c.muted, c.card, 4.5);
  const fieldId = useId();
  const emojis = guestbookEmojis(invitationType);
  const [msgs, setMsgs] = useState<Message[]>([]);
  // What the guest typed, if anything; until then their own name (known
  // once InviteClient has loaded the guest) fills the field.
  const [typedAuthor, setAuthor] = useState<string | null>(null);
  const author = typedAuthor ?? predefinedAuthor ?? "";
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [authorFocused, setAuthorFocused] = useState(false);
  const [contentFocused, setContentFocused] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [page, setPage] = useState(1);
  const [newMsgId, setNewMsgId] = useState<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToListTop = () => {
    listTopRef.current?.scrollIntoView?.({ behavior: scrollBehaviour(), block: "nearest" });
  };

  useEffect(() => {
    async function load() {
      const messages = await getMessages(invitationId);
      setMsgs(messages);
      setPage(1);
    }
    load();
  }, [invitationId]);

  // Auto-grow textarea
  const autoGrow = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, []);

  useEffect(() => { autoGrow(); }, [content, autoGrow]);

  const handleEmojiInsert = (emoji: string) => {
    const next = (content + emoji).slice(0, MAX_CONTENT);
    setContent(next);
    setTimeout(() => {
      const el = textareaRef.current;
      if (el) { el.focus(); el.setSelectionRange(next.length, next.length); }
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author || !content.trim()) return;
    setSending(true);
    setStatus(null);
    try {
      const m = await addMessage({ invitationId, author, content, guestId });
      if (m) {
        setSubmitSuccess(true);
        setTimeout(() => setSubmitSuccess(false), 2200);
        if (m.approved) {
          setMsgs(prev => [m, ...prev]);
          setNewMsgId(m.id);
          setPage(1);
          setTimeout(scrollToListTop, 400);
          setStatus({ message: "Mensagem publicada com sucesso no mural! 💌", type: 'success' });
        } else {
          setStatus({
            message: moderationPendingMessage(invitationType),
            type: 'info'
          });
        }
        if (!predefinedAuthor) setAuthor(null);
        setContent("");
      } else {
        setStatus({ message: "Não conseguimos enviar a sua mensagem. Veja a internet e toque outra vez.", type: 'error' });
      }
    } catch {
      setStatus({ message: "Não conseguimos enviar a sua mensagem. Veja a internet e toque outra vez.", type: 'error' });
    }
    setSending(false);
  };

  const floatingLabelStyle = (focused: boolean, hasValue: boolean): React.CSSProperties => ({
    position: "absolute",
    left: "1.1rem",
    top: focused || hasValue ? "-0.5rem" : "50%",
    transform: focused || hasValue ? "translateY(0) scale(0.78)" : "translateY(-50%) scale(1)",
    transformOrigin: "left center",
    color: focused ? c.primary : readableOn(c.label ?? c.muted, c.card, 4.5),
    fontFamily: `'${fonts.body}', sans-serif`,
    fontSize: "0.95rem",
    fontWeight: focused || hasValue ? 700 : 400,
    pointerEvents: "none",
    transition: "all 0.22s cubic-bezier(0.4,0,0.2,1)",
    background: focused || hasValue ? c.card : "transparent",
    padding: focused || hasValue ? "0 0.3rem" : "0",
    borderRadius: 4,
    zIndex: 1,
    lineHeight: 1,
    letterSpacing: focused || hasValue ? "0.06em" : 0,
    textTransform: focused || hasValue ? "uppercase" : "none",
  });

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "1.1rem 1rem 0.9rem 1rem",
    borderRadius: "1rem",
    border: `1.5px solid ${authorFocused || author ? c.primary + "80" : c.primary + "20"}`,
    background: "transparent",
    color: c.text,
    outline: "none",
    fontFamily: `'${fonts.body}', sans-serif`,
    fontSize: "0.95rem",
    transition: "border-color 0.2s, box-shadow 0.2s",
    boxSizing: "border-box",
    boxShadow: authorFocused ? `0 0 0 3px ${c.primary}15` : "none",
  };

  // Newest first — the API already returns messages ordered by createdAt
  // desc, and a freshly-submitted message is prepended in the same order.
  const approvedMsgs = msgs.filter(m => m.approved);
  const totalPages = Math.max(1, Math.ceil(approvedMsgs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageMsgs = approvedMsgs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section style={{ width: "100%", maxWidth: 700 }}>
      {title && title.trim() !== "" && (
        <SectionTitle title={title} colors={c} fonts={fonts} />
      )}

      <form
        className="guestbook-form"
        onSubmit={handleSubmit}
        style={{
          background: c.card,
          padding: "2rem",
          borderRadius: "2rem",
          border: `1px solid ${c.primary}15`,
          marginBottom: "3rem",
          position: "relative",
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
              style={{ overflow: "hidden", marginBottom: "1.25rem" }}
            >
              <div
                role={status.type === 'error' ? 'alert' : 'status'}
                style={{
                  padding: "0.9rem 1.25rem",
                  borderRadius: "1rem",
                  fontSize: "0.9rem",
                  lineHeight: 1.5,
                  fontWeight: 500,
                  background: status.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : status.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : `${c.primary}10`,
                  border: `1px solid ${status.type === 'success' ? 'rgba(34, 197, 94, 0.3)' : status.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : `${c.primary}30`}`,
                  color: c.text,
                  display: "flex", alignItems: "center", gap: "0.5rem",
                }}
              >
                {status.message}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Author field */}
        <div style={{ position: "relative", marginBottom: "1.25rem" }}>
          {/* Author row: avatar + input */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <AnimatePresence>
              {author.trim().length >= 2 && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                >
                  <Avatar name={author} size={42} />
                </motion.div>
              )}
            </AnimatePresence>
            <div style={{ position: "relative", flex: 1 }}>
              <label htmlFor={`${fieldId}-author`} style={floatingLabelStyle(authorFocused, !!author)}>O vosso nome</label>
              <input
                id={`${fieldId}-author`}
                type="text"
                autoComplete="name"
                value={author}
                onChange={e => setAuthor(e.target.value)}
                onFocus={() => setAuthorFocused(true)}
                onBlur={() => setAuthorFocused(false)}
                readOnly={!!predefinedAuthor}
                style={{
                  ...inputStyle,
                  borderColor: authorFocused ? `${c.primary}80` : `${c.primary}20`,
                  boxShadow: authorFocused ? `0 0 0 3px ${c.primary}15` : "none",
                  opacity: predefinedAuthor ? 0.75 : 1,
                  cursor: predefinedAuthor ? "not-allowed" : "text",
                }}
              />
            </div>
          </div>
        </div>

        {/* Emoji quick-pick */}
        <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
          {emojis.map(emoji => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleEmojiInsert(emoji)}
              style={{
                background: `${c.primary}08`,
                border: `1px solid ${c.primary}15`,
                borderRadius: "0.6rem",
                width: "2.75rem", height: "2.75rem",
                fontSize: "1.25rem",
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.15s ease",
                flexShrink: 0,
                opacity: 1,
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.25)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)"; }}
              title={`Inserir ${emoji}`}
              aria-label={`Inserir ${emoji}`}
            >
              <span>{emoji}</span>
            </button>
          ))}
        </div>

        {/* Textarea */}
        <div style={{ position: "relative", marginBottom: "0.75rem" }}>
          <div style={{ position: "relative" }}>
            <label
              htmlFor={`${fieldId}-content`}
              style={{
                ...floatingLabelStyle(contentFocused, !!content),
                top: contentFocused || content ? "-0.5rem" : "1.1rem",
                transform: contentFocused || content ? "translateY(0) scale(0.78)" : "translateY(0) scale(1)",
              }}
            >
              A vossa mensagem de carinho...
            </label>
            <textarea
              id={`${fieldId}-content`}
              ref={textareaRef}
              value={content}
              onChange={e => { setContent(e.target.value.slice(0, MAX_CONTENT)); autoGrow(); }}
              onFocus={() => setContentFocused(true)}
              onBlur={() => setContentFocused(false)}
              rows={3}
              style={{
                width: "100%",
                padding: "1.1rem 1rem 2.5rem 1rem",
                borderRadius: "1rem",
                border: `1.5px solid ${contentFocused ? `${c.primary}80` : `${c.primary}20`}`,
                background: "transparent",
                color: c.text,
                outline: "none",
                fontFamily: `'${fonts.body}', sans-serif`,
                fontSize: "0.95rem",
                transition: "border-color 0.2s, box-shadow 0.2s",
                boxSizing: "border-box",
                resize: "none",
                minHeight: 90,
                boxShadow: contentFocused ? `0 0 0 3px ${c.primary}15` : "none",
                lineHeight: 1.6,
              }}
            />
            {/* Circular counter + count */}
            <div style={{
              position: "absolute", bottom: "0.65rem", right: "0.75rem",
              display: "flex", alignItems: "center", gap: "0.35rem",
              pointerEvents: "none",
            }}>
              <span style={{
                fontSize: "0.75rem", fontWeight: 600,
                color: content.length >= MAX_CONTENT * 0.9 ? readableOn("#EF4444", c.card, 4.5) : quiet,
                transition: "color 0.2s",
                opacity: content.length > 0 ? 1 : 0,
              }}>
                {content.length}/{MAX_CONTENT}
              </span>
              <CircularProgress value={content.length} max={MAX_CONTENT} size={30} primary={c.primary} track={c.track} />
            </div>
          </div>
        </div>

        {/* Submit button */}
        <AnimatePresence mode="wait">
          <motion.button
            key={submitSuccess ? "success" : "idle"}
            type={submitSuccess ? "button" : "submit"}
            disabled={sending || !content.trim() || !author.trim()}
            initial={{ scale: 0.97, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.97, opacity: 0 }}
            transition={{ duration: 0.18 }}
            style={{
              width: "100%",
              padding: "1rem",
              marginTop: "0.25rem",
              borderRadius: "999px",
              background: submitSuccess
                ? "linear-gradient(135deg, #22C55E, #16A34A)"
                : content.trim() && author.trim()
                  ? `linear-gradient(135deg, ${c.primary}, ${c.secondary})`
                  : c.disabled ?? `${c.primary}40`,
              color: c.disabled && !submitSuccess && !(content.trim() && author.trim()) ? c.text : c.onPrimary ?? "white",
              border: "none",
              fontWeight: 800,
              fontSize: "1rem",
              cursor: (sending || !content.trim() || !author.trim()) ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.5rem",
              transition: "background 0.25s, box-shadow 0.25s",
              boxShadow: submitSuccess
                ? "0 8px 24px rgba(34,197,94,0.4)"
                : content.trim() && author.trim()
                  ? `0 8px 24px ${c.primary}35`
                  : "none",
              fontFamily: `'${fonts.body}', sans-serif`,
              letterSpacing: "0.01em",
            }}
          >
            {submitSuccess ? (
              <>
                <motion.span
                  initial={{ scale: 0, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15 }}
                  style={{ fontSize: "1.2rem" }}
                >
                  💌
                </motion.span>
                Mensagem Enviada!
              </>
            ) : sending ? (
              <>
                <span style={{ display: "inline-block", animation: "spin 0.8s linear infinite", fontSize: "1rem" }}>⏳</span>
                A enviar...
              </>
            ) : (
              "Enviar Mensagem"
            )}
          </motion.button>
        </AnimatePresence>
      </form>

      {/* Message list */}
      <div ref={listTopRef} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <AnimatePresence initial={false}>
          {pageMsgs.map(m => (
            <motion.div
              key={m.id}
              className="guestbook-card"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              style={{
                background: m.id === newMsgId ? `${c.primary}08` : `${c.card}CC`,
                padding: "1.4rem 1.5rem",
                borderRadius: "1.5rem",
                border: m.id === newMsgId ? `1.5px solid ${c.primary}40` : `1px solid ${c.primary}10`,
                boxShadow: m.id === newMsgId ? `0 8px 32px ${c.primary}10` : "none",
                transition: "box-shadow 0.3s, border-color 0.3s",
                cursor: "default",
              }}
              whileHover={{ y: -3, boxShadow: `0 12px 32px ${c.primary}12` }}
            >
              <div style={{ display: "flex", gap: "0.85rem", alignItems: "flex-start" }}>
                <Avatar name={m.author} size={38} fill={fill} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem", gap: "0.75rem" }}>
                    <div style={{ fontWeight: 800, color: c.primary, fontSize: "0.95rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {m.author}
                    </div>
                    {m.createdAt && (
                      <div style={{ fontSize: "0.78rem", color: quiet, whiteSpace: "nowrap", flexShrink: 0 }}>
                        {formatRelativeTime(m.createdAt)}
                      </div>
                    )}
                  </div>
                  <div style={{ lineHeight: 1.65, color: c.text, fontSize: "0.9rem", wordBreak: "break-word" }}>
                    {m.content}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", marginTop: "1.75rem" }}>
          <button
            type="button"
            onClick={() => {
              setPage(p => Math.max(1, p - 1));
              scrollToListTop();
            }}
            disabled={currentPage === 1}
            style={{
              display: "flex", alignItems: "center", gap: "0.35rem",
              minHeight: 44, padding: "0.55rem 1.1rem",
              borderRadius: "999px",
              border: `1.5px solid ${c.primary}20`,
              background: "transparent",
              color: c.primary,
              fontFamily: `'${fonts.body}', sans-serif`,
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: currentPage === 1 ? "not-allowed" : "pointer",
              opacity: currentPage === 1 ? 0.35 : 1,
              transition: "opacity 0.2s",
            }}
          >
            ‹ Anteriores
          </button>
          <span style={{ fontSize: "0.85rem", color: quiet, fontWeight: 600, whiteSpace: "nowrap" }}>
            Página {currentPage} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => {
              setPage(p => Math.min(totalPages, p + 1));
              scrollToListTop();
            }}
            disabled={currentPage === totalPages}
            style={{
              display: "flex", alignItems: "center", gap: "0.35rem",
              minHeight: 44, padding: "0.55rem 1.1rem",
              borderRadius: "999px",
              border: `1.5px solid ${c.primary}20`,
              background: "transparent",
              color: c.primary,
              fontFamily: `'${fonts.body}', sans-serif`,
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: currentPage === totalPages ? "not-allowed" : "pointer",
              opacity: currentPage === totalPages ? 0.35 : 1,
              transition: "opacity 0.2s",
            }}
          >
            Seguintes ›
          </button>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </section>
  );
}
