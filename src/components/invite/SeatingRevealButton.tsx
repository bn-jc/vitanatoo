"use client";
import React, { useCallback, useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { Clock, Table as TableIcon, X } from "lucide-react";
import { getTables, type Guest, type Table, type InviteColors, type InviteFonts } from "@/lib/invitations";
import { trackInviteFeature, type InviteTrackingContext } from "@/lib/posthog-client";
import { isRegistryRevealed } from "@/lib/registry-reveal";
import { formatDate } from "@/lib/date-utils";
import { scrollBehaviour } from "@/lib/scroll-behaviour";
import SeatMap from "./SeatMap";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import { peopleComing } from "@/lib/guests/attending";
import { renderFormattedText } from "@/lib/richText";

interface SeatingRevealButtonProps {
  /** Who's preparing the seats, in the guest's words: "os noivos" (default) or, on a birthday, "quem convida". */
  hosts?: string;
  invitationId: string;
  colors: InviteColors;
  fonts: InviteFonts;
  revealDate?: string;
  /** Extra text shown under the "será revelada no dia…" message before the reveal date. */
  revealNote?: string;
  /** Set when the invitation shows a gift registry: the "em breve" message
   * then adds a line saying when the list will be shared (or that it's out). */
  registry?: { revealDate?: string };
  guest?: Guest | null;
  title?: string;
  tracking?: InviteTrackingContext;
  /** They said they can't come: there's no seat to show them. */
  declined?: boolean;
  /** Draw the table from above with the guest's chairs (Invitation.showSeatMap). */
  showSeatMap?: boolean;
}

/**
 * The seating chart is a "reveal" moment for a specific guest, not a
 * scrollable page section: there's nothing meaningful to show a visitor who
 * isn't a known guest (no table to reveal), so unlike Story/Program/Gallery
 * this renders as a floating button instead of taking a slot in the page's
 * scroll flow / nav bar. Tapping it opens a modal with the "Em breve"
 * countdown before the reveal date, or the guest's table after it.
 */
export default function SeatingRevealButton({ invitationId, colors: c, fonts, revealDate, revealNote, registry, guest, title = "Mapa de Mesas", tracking, showSeatMap = false, hosts = "os noivos", declined = false }: SeatingRevealButtonProps) {
  const [tables, setTables] = useState<Table[]>([]);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  // Focus in and back, Tab kept inside, Escape and the phone's back close it.
  useDialogA11y(dialogRef, open, close);
  // The invitation stays where it was behind it.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isRevealed = !revealDate || new Date() >= new Date(revealDate);

  // Out of the way while the answer's card is under it: the question, its
  // buttons and the address stay clear of it.
  const buttonRef = useRef<HTMLButtonElement>(null);
  const shown = !!guest && !declined;
  useEffect(() => {
    const card = document.getElementById("rsvp-card");
    if (!shown || !card || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => buttonRef.current?.toggleAttribute("data-over-answer", entry.isIntersecting),
      { rootMargin: "-70% 0px 0px 0px" },
    );
    observer.observe(card);
    return () => observer.disconnect();
  }, [shown]);

  useEffect(() => {
    if (!guest || declined || !isRevealed) return;
    async function load() {
      const data = await getTables(invitationId);
      setTables(data);
    }
    load();
  }, [invitationId, guest, declined, isRevealed]);

  // No known guest, or one who isn't coming: there's no table to reveal, so there's nothing to show.
  if (!guest || declined) return null;

  const table = tables.find(t => t.id === guest.tableId);
  const registryOut = registry ? isRegistryRevealed({ registryRevealDate: registry.revealDate }) : false;

  return (
    <>
      <motion.button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen(true);
          trackInviteFeature(
            "table",
            isRevealed && table ? "viewed" : "opened",
            { ...tracking, guestSlug: guest.slug, guestName: guest.name },
            table ? { table: table.name } : undefined
          );
        }}
        className="seating-reveal-btn"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        whileTap={{ scale: 0.96 }}
        style={{
          position: "fixed",
          right: "1.5rem",
          zIndex: 900,
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.75rem 1.1rem",
          borderRadius: "999px",
          border: "none",
          cursor: "pointer",
          background: isRevealed ? c.primary : `${c.primary}CC`,
          color: c.onPrimary ?? "white",
          fontWeight: 700,
          fontSize: "0.82rem",
          fontFamily: `'${fonts.body}', sans-serif`,
          boxShadow: `0 10px 30px ${c.primary}40`,
        }}
      >
        {isRevealed ? <TableIcon size={16} /> : <Clock size={16} />}
        {isRevealed ? "A Minha Mesa" : "Mesa em Breve"}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="seating-reveal-title"
            onClick={() => setOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "1.5rem",
              overflowY: "auto",
              outline: "none"
            }}
          >
            <motion.div
              initial={{ scale: 0.94, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 16, opacity: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              onClick={e => e.stopPropagation()}
              style={{
                background: c.card,
                color: c.text,
                fontFamily: `'${fonts.body}', sans-serif`,
                border: `1.5px solid ${c.primary}30`,
                borderRadius: "2rem",
                padding: "2.5rem 2rem",
                maxWidth: "420px",
                width: "100%",
                boxShadow: "0 25px 50px rgba(0,0,0,0.25)",
                position: "relative",
                textAlign: "center",
              }}
            >
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setOpen(false)}
                style={{ position: "absolute", top: "0.75rem", right: "0.75rem", width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: c.muted, cursor: "pointer" }}
              >
                <X size={20} aria-hidden="true" />
              </button>

              {!isRevealed ? (
                <>
                  <div style={{ width: 72, height: 72, borderRadius: "50%", background: `${c.primary}10`, color: c.primary, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
                    <Clock size={32} />
                  </div>
                  <h3 id="seating-reveal-title" style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.4rem", marginBottom: "0.5rem", color: c.primary }}>{title}</h3>
                  <p style={{ color: c.muted, margin: 0, lineHeight: 1.6 }}>
                    Olá {guest.name}, {hosts} {hosts === "os noivos" ? "ainda estão" : "ainda está"} a preparar, com todo o carinho, o seu lugar especial.
                    A sua mesa será revelada no dia{" "}
                    <strong style={{ color: c.text }}>{formatDate(revealDate!)}</strong>.
                  </p>
                  {registry && (
                    <p style={{ color: c.muted, margin: "0.75rem 0 0", lineHeight: 1.6 }}>
                      {registryOut ? (
                        "Caso queira presentear, a lista de presentes já está disponível."
                      ) : (
                        <>
                          Caso queira presentear, {hosts} {hosts === "os noivos" ? "partilharão" : "partilhará"} a lista de presentes a partir do dia{" "}
                          <strong style={{ color: c.text }}>{formatDate(registry.revealDate!)}</strong>.
                        </>
                      )}
                    </p>
                  )}
                  {registry && registryOut && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        // After the dialog has let go of the page and stepped back in the history, which would undo the scroll.
                        window.setTimeout(() => document.getElementById("registry")?.scrollIntoView({ behavior: scrollBehaviour() }), 250);
                      }}
                      style={{ marginTop: "1rem", minHeight: 44, padding: "0.6rem 1.25rem", borderRadius: "999px", background: "transparent", color: c.primary, border: `1px solid ${c.primary}40`, fontSize: "0.85rem", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      Ver Lista de Presentes
                    </button>
                  )}
                  {revealNote?.trim() && (
                    <p style={{ color: c.muted, margin: "0.75rem 0 0", lineHeight: 1.6, whiteSpace: "pre-line" }}>{renderFormattedText(revealNote.trim(), "story", c)}</p>
                  )}
                </>
              ) : !table ? (
                <>
                  <div style={{ width: 72, height: 72, borderRadius: "50%", background: `${c.primary}10`, color: c.primary, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem" }}>
                    <TableIcon size={32} />
                  </div>
                  <h3 id="seating-reveal-title" style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.4rem", marginBottom: "0.5rem" }}>Organizando Lugares</h3>
                  <p style={{ color: c.muted, margin: 0 }}>Olá {guest.name}, o seu lugar está a ser preparado {hosts === "os noivos" ? "pelos noivos" : `por ${hosts}`}. Por favor, volte a verificar mais tarde!</p>
                </>
              ) : (
                <>
                  <div style={{ width: 72, height: 72, borderRadius: "50%", background: c.primary, color: c.onPrimary ?? "white", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem", boxShadow: `0 10px 30px ${c.primary}40` }}>
                    <TableIcon size={32} />
                  </div>
                  <h3 id="seating-reveal-title" style={{ fontFamily: `'${fonts.heading}', serif`, fontSize: "1.5rem", marginBottom: "0.75rem" }}>Lugar Reservado!</h3>
                  <p style={{ color: c.muted, marginBottom: "1.25rem" }}>Olá {guest.name}, temos um lugar especial para si na:</p>
                  {showSeatMap ? (
                    <SeatMap tableName={table.name} capacity={table.capacity} seated={table.seated ?? peopleComing(guest)} mine={peopleComing(guest) || 1} c={c} f={fonts} />
                  ) : (
                    <div style={{ fontSize: "2.4rem", fontWeight: 900, color: c.primary, background: `${c.primary}10`, padding: "1.25rem", borderRadius: "1.25rem", letterSpacing: "-0.02em" }}>
                      {table.name}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
