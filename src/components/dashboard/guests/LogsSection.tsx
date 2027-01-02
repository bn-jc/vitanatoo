"use client";
import React, { useState } from "react";
import { Search, Loader2, Check, AlertTriangle, Hand, RotateCcw, ChevronDown, MessageSquare } from "lucide-react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { useToast } from "@/components/ui/Toast";
import { useSendMessage } from "@/hooks/guests/useSendMessage";
import SendMessageModal from "@/components/dashboard/guests/messages/SendMessageModal";
import { getInitials, avatarColour } from "@/lib/guestAvatar";
import { renderFormattedText } from "@/lib/richText";
import { normalizeSearch } from "@/hooks/guests/useGuestFilters";
import { groupByDay, matchesHistoryFilter, mergeSends, reachedCount, resolvedFailures, type HistoryFilter, type HistoryMessage } from "@/lib/guests/messageHistory";
import { displayPhone } from "@/lib/guest-phones";
import type { Guest } from "@/lib/invitations";

const PAGE_SIZE = 30;

const FILTERS: { id: HistoryFilter; label: string }[] = [
  { id: "ALL", label: "Todas" },
  { id: "FAILED", label: "Falharam" },
  { id: "WHATSAPP", label: "Enviadas por WhatsApp" },
  { id: "MANUAL", label: "Marcadas à mão" },
];

/** What happened to a message, in plain words. */
function StatusLine({ log, resolved }: { log: HistoryMessage; resolved: boolean }) {
  if (log.status === "FAILED") {
    return (
      <span className="history-status" style={{ color: resolved ? "hsl(var(--fg2))" : "hsl(var(--error))" }}>
        <AlertTriangle size={12} /> {resolved ? "Falhou — enviada depois com sucesso" : "Falhou — não chegou ao convidado"}
      </span>
    );
  }
  if (log.channel === "MANUAL") {
    return <span className="history-status" style={{ color: "hsl(var(--fg2))" }}><Hand size={12} /> Marcado como contactado</span>;
  }
  const reached = reachedCount(log);
  if (reached < log.numbers.length) {
    return <span className="history-status" style={{ color: "hsl(var(--warn))" }}><AlertTriangle size={12} /> Chegou a {reached} de {log.numbers.length} números</span>;
  }
  return <span className="history-status" style={{ color: "hsl(var(--ok))" }}><Check size={12} /> Enviada por WhatsApp{log.numbers.length > 1 ? ` para os ${log.numbers.length} números` : ""}</span>;
}

/**
 * Every message sent to the guests (or marked as sent by hand), newest
 * first and grouped by day. Tap one to read it as the guest got it; a
 * failed one can be retried from here.
 */
export default function LogsSection() {
  const {
    inv,
    guests,
    sentMessages: sentRows,
    loadingLogs,
    setActiveSection,
    refreshData,
    loadLogs,
    togglePublish,
    editGuest,
  } = useGuestContext();
  const { success } = useToast();
  const { sendOne } = useSendMessage();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HistoryFilter>("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [retryGuest, setRetryGuest] = useState<Guest | null>(null);

  // A new filter or search starts from the top, adjusted during render
  // (not an effect) per https://react.dev/learn/you-might-not-need-an-effect.
  const filterKey = `${filter}|${search}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisible(PAGE_SIZE);
  }

  if (!inv) return null;

  const sentMessages = mergeSends(sentRows);
  const resolved = resolvedFailures(sentMessages);
  const counts: Record<HistoryFilter, number> = {
    ALL: sentMessages.length,
    FAILED: sentMessages.filter((m) => matchesHistoryFilter(m, "FAILED")).length,
    WHATSAPP: sentMessages.filter((m) => matchesHistoryFilter(m, "WHATSAPP")).length,
    MANUAL: sentMessages.filter((m) => matchesHistoryFilter(m, "MANUAL")).length,
  };
  const openFailures = sentMessages.filter((m) => m.status === "FAILED" && !resolved.has(m.id)).length;

  const q = normalizeSearch(search);
  const filtered = sentMessages.filter((m) =>
    matchesHistoryFilter(m, filter) &&
    (!q || normalizeSearch(m.guest?.name ?? "").includes(q) || normalizeSearch(m.message).includes(q) || m.numbers.some((n) => n.recipient.includes(q.replace(/\s/g, ""))))
  );
  const shown = filtered
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, visible);
  const groups = groupByDay(shown);

  const guestById = new Map((guests ?? []).map((g) => [g.id, g]));

  // A draft's links don't open, so retrying first asks to publish.
  const retry = (guest: Guest) => {
    if (inv.status !== "PUBLISHED") { togglePublish(); return; }
    setRetryGuest(guest);
  };

  const handleRetrySend = async (guest: Guest) => {
    const ok = await sendOne(guest, "WHATSAPP");
    if (ok) success(`Mensagem enviada para ${guest.name}!`);
    // A failed send is recorded too, and shows on the guest.
    await refreshData();
    await loadLogs();
    return ok;
  };

  if (loadingLogs && sentMessages.length === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={36} />
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontWeight: 500 }}>A carregar histórico...</p>
      </div>
    );
  }

  if (sentMessages.length === 0) {
    return (
      <div className="glass" style={{ textAlign: "center", padding: "3rem 1.5rem", borderRadius: "1.5rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.85rem" }}>
        <MessageSquare size={30} style={{ color: "hsl(var(--p))" }} />
        <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", margin: 0 }}>Ainda não enviou mensagens</h2>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", margin: 0, maxWidth: 420 }}>
          Quando enviar convites ou lembretes aos convidados, cada mensagem aparece aqui, com a indicação se chegou ou não.
        </p>
        <button type="button" className="btn btn-primary" style={{ color: "white", marginTop: "0.5rem" }} onClick={() => setActiveSection("broadcast")}>
          Enviar convites
        </button>
      </div>
    );
  }

  return (
    <>
      <p className="history-summary">
        <strong>{counts.ALL}</strong> {counts.ALL === 1 ? "mensagem" : "mensagens"}
        {openFailures > 0 && (
          <> · <span style={{ color: "hsl(var(--error))", fontWeight: 700 }}>{openFailures} por reenviar</span></>
        )}
      </p>

      <div className="history-toolbar">
        <div className="input-wrap" style={{ flex: 1, minWidth: 0 }}>
          <Search className="input-icon" size={16} />
          <input
            type="text"
            className="input"
            aria-label="Procurar nas mensagens"
            placeholder="Procurar por convidado ou texto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="history-filters no-scrollbar" role="group" aria-label="Filtrar mensagens">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              className={`history-chip${filter === f.id ? " active" : ""}${f.id === "FAILED" && openFailures > 0 ? " urgent" : ""}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label} <span className="history-chip-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass" style={{ textAlign: "center", padding: "2.5rem 1.5rem", borderRadius: "1.25rem" }}>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.92rem", margin: 0 }}>
            {filter === "FAILED" && !q ? "Nenhuma mensagem falhou. ✅" : "Nenhuma mensagem encontrada."}
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {groups.map((group) => (
            <section key={group.label} aria-label={group.label}>
              <h2 className="history-day">{group.label}</h2>
              <div className="history-list glass">
                {group.messages.map((log) => {
                  const name = log.guest?.name || "Convidado removido";
                  const isOpen = expanded === log.id;
                  const guest = guestById.get(log.guestId);
                  const canRetry = log.status === "FAILED" && !resolved.has(log.id) && !!guest;
                  const time = new Date(log.createdAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
                  return (
                    <div key={log.id} className={`history-row${isOpen ? " open" : ""}`}>
                      <button
                        type="button"
                        className="history-row-main"
                        aria-expanded={isOpen}
                        onClick={() => setExpanded(isOpen ? null : log.id)}
                      >
                        <span
                          className="history-avatar"
                          style={{ background: avatarColour(name) }}
                        >
                          {getInitials(name)}
                        </span>
                        <span className="history-text">
                          <span className="history-name-row">
                            <span className="history-name">{name}</span>
                            <span className="history-time">{time}</span>
                          </span>
                          <StatusLine log={log} resolved={resolved.has(log.id)} />
                          {!isOpen && <span className="history-preview">{log.message.replace(/\s+/g, " ")}</span>}
                        </span>
                        <ChevronDown size={16} className="history-chevron" aria-hidden="true" />
                      </button>
                      {isOpen && (
                        <div className="history-detail">
                          <div className="history-bubble">{renderFormattedText(log.message, "whatsapp")}</div>
                          <div className="history-detail-meta">
                            {log.numbers.length === 1 ? <span>Para {displayPhone(log.recipient)}</span> : (
                              <span style={{ display: "flex", flexWrap: "wrap", gap: "0.2rem 1rem" }}>
                                {log.numbers.map((n) => (
                                  <span key={n.recipient} className="history-status" style={{ color: n.status === "SENT" ? "hsl(var(--ok))" : "hsl(var(--warn))" }}>
                                    {n.status === "SENT" ? <Check size={12} /> : <AlertTriangle size={12} />} {displayPhone(n.recipient)}: {n.status === "SENT" ? "enviada" : "não chegou"}
                                  </span>
                                ))}
                              </span>
                            )}
                            {canRetry && (
                              <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} onClick={() => retry(guest!)}>
                                <RotateCcw size={14} /> Tentar de novo
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      {!isOpen && canRetry && (
                        <button type="button" className="history-retry" onClick={() => retry(guest!)} aria-label={`Tentar de novo para ${name}`}>
                          <RotateCcw size={13} /> <span>Tentar de novo</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          {filtered.length > shown.length && (
            <button type="button" className="btn btn-ghost" style={{ alignSelf: "center", fontSize: "0.88rem" }} onClick={() => setVisible((n) => n + PAGE_SIZE)}>
              Mostrar mensagens mais antigas
            </button>
          )}
        </div>
      )}

      {retryGuest && (
        <SendMessageModal
          guest={retryGuest}
          onClose={() => setRetryGuest(null)}
          onSend={handleRetrySend}
          onEditGuest={() => editGuest(retryGuest.id)}
        />
      )}
    </>
  );
}
