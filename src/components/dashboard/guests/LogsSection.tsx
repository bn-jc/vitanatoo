"use client";
import React, { useState } from "react";
import { Search, Loader2, Send } from "lucide-react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";

const PAGE_SIZE = 10;

export default function LogsSection() {
  const {
    inv,
    sentMessages,
    loadingLogs,
    setActiveSection,
  } = useGuestContext();

  const [logsSearchTerm, setLogsSearchTerm] = useState("");
  const [logsChannelFilter, setLogsChannelFilter] = useState<"ALL" | "SMS" | "WHATSAPP" | "MANUAL">("ALL");
  const [expandedLogIds, setExpandedLogIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  // Reset to page 1 whenever the filters change, adjusted during render
  // (not an effect) per https://react.dev/learn/you-might-not-need-an-effect.
  const filterKey = `${logsChannelFilter}|${logsSearchTerm}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
  }

  if (!inv) return null;

  const handleGoToMessages = () => {
    setActiveSection("broadcast");
  };

  return (
    <>
      {/* Logs search & filters */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
          <Search size={18} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2)/0.5)" }} />
          <input
            type="text"
            placeholder="Pesquisar por convidado ou mensagem..."
            value={logsSearchTerm}
            onChange={(e) => setLogsSearchTerm(e.target.value)}
            style={{ width: "100%", padding: "0.85rem 1rem 0.85rem 2.8rem", border: "1px solid hsl(var(--border))", borderRadius: "14px", background: "hsl(var(--card))", color: "hsl(var(--fg))", fontSize: "0.9rem", boxSizing: "border-box" }}
          />
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            onClick={() => setLogsChannelFilter("ALL")}
            style={{
              padding: "0.6rem 1.2rem",
              borderRadius: "10px",
              border: logsChannelFilter === "ALL" ? "none" : "1px solid hsl(var(--border))",
              background: logsChannelFilter === "ALL" ? "hsl(var(--p))" : "transparent",
              color: logsChannelFilter === "ALL" ? "white" : "hsl(var(--fg))",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Todos
          </button>
          <button
            onClick={() => setLogsChannelFilter("SMS")}
            style={{
              padding: "0.6rem 1.2rem",
              borderRadius: "10px",
              border: logsChannelFilter === "SMS" ? "none" : "1px solid hsl(var(--border))",
              background: logsChannelFilter === "SMS" ? "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2, var(--s))))" : "transparent",
              color: logsChannelFilter === "SMS" ? "white" : "hsl(var(--fg))",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            SMS
          </button>
          <button
            onClick={() => setLogsChannelFilter("WHATSAPP")}
            style={{
              padding: "0.6rem 1.2rem",
              borderRadius: "10px",
              border: logsChannelFilter === "WHATSAPP" ? "none" : "1px solid hsl(var(--border))",
              background: logsChannelFilter === "WHATSAPP" ? "#25D366" : "transparent",
              color: logsChannelFilter === "WHATSAPP" ? "white" : "hsl(var(--fg))",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            WhatsApp
          </button>
          <button
            onClick={() => setLogsChannelFilter("MANUAL")}
            style={{
              padding: "0.6rem 1.2rem",
              borderRadius: "10px",
              border: logsChannelFilter === "MANUAL" ? "none" : "1px solid hsl(var(--border))",
              background: logsChannelFilter === "MANUAL" ? "hsl(var(--fg2))" : "transparent",
              color: logsChannelFilter === "MANUAL" ? "white" : "hsl(var(--fg))",
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            Manual
          </button>
        </div>
      </div>

      {loadingLogs ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
          <Loader2 className="spin" style={{ color: "hsl(var(--p))" }} size={36} />
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", fontWeight: 500 }}>A carregar histórico...</p>
        </div>
      ) : (() => {
        const filteredLogs = sentMessages.filter(log => {
          const matchesChannel = logsChannelFilter === "ALL" || log.channel === logsChannelFilter;
          const searchLower = logsSearchTerm.toLowerCase();
          const guestName = log.guest?.name || "";
          const matchesSearch = guestName.toLowerCase().includes(searchLower) ||
            log.recipient.includes(searchLower) ||
            log.message.toLowerCase().includes(searchLower);
          return matchesChannel && matchesSearch;
        });

        if (filteredLogs.length === 0) {
          return (
            <div style={{ textAlign: "center", padding: "3rem 1.5rem", background: "hsl(var(--card))", border: "1px dashed hsl(var(--border))", borderRadius: "16px" }}>
              <p style={{ color: "hsl(var(--fg2))", fontSize: "0.95rem" }}>
                Nenhuma mensagem enviada encontrada.
              </p>
            </div>
          );
        }

        const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
        const currentPage = Math.min(page, totalPages);
        const pageLogs = filteredLogs.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

        return (
          <>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {pageLogs.map(log => {
              const date = new Date(log.createdAt);
              const formattedDate = date.toLocaleDateString("pt-MZ", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric"
              });
              const formattedTime = date.toLocaleTimeString("pt-MZ", {
                hour: "2-digit",
                minute: "2-digit"
              });

              return (
                <div
                  key={log.id}
                  style={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "16px",
                    padding: "1.25rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                    boxShadow: "0 4px 12px hsl(var(--fg) / 0.01)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.5rem" }}>
                    <div>
                      <h4 style={{ fontWeight: 600, fontSize: "1rem", color: "hsl(var(--fg))", margin: 0 }}>
                        {log.guest?.name || "Convidado Desconhecido"}
                      </h4>
                      <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", display: "block", marginTop: "0.15rem" }}>
                        Destinatário: {log.recipient}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      {log.channel === "WHATSAPP" && (
                        <span style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: "rgba(37, 211, 102, 0.1)",
                          color: "#25D366",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "999px",
                          textTransform: "uppercase",
                          border: "1px solid rgba(37, 211, 102, 0.2)"
                        }}>
                          WhatsApp
                        </span>
                      )}
                      {log.channel === "SMS" && (
                        <span style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: "linear-gradient(135deg, hsl(var(--p)), hsl(var(--p2, var(--s))))",
                          color: "white",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "999px",
                          textTransform: "uppercase"
                        }}>
                          SMS
                        </span>
                      )}
                      {log.channel === "MANUAL" && (
                        <span style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: "hsl(var(--fg2)/0.1)",
                          color: "hsl(var(--fg2))",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "999px",
                          textTransform: "uppercase",
                          border: "1px solid hsl(var(--border))"
                        }}>
                          Manual
                        </span>
                      )}

                      {log.status === "SENT" ? (
                        <span style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: "hsl(145 60% 50% / 0.1)",
                          color: "hsl(145 60% 50%)",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "999px",
                          textTransform: "uppercase",
                          border: "1px solid hsl(145 60% 50% / 0.2)"
                        }}>
                          Enviado
                        </span>
                      ) : (
                        <span style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          background: "hsl(350 70% 50% / 0.1)",
                          color: "hsl(350 70% 50%)",
                          padding: "0.25rem 0.6rem",
                          borderRadius: "999px",
                          textTransform: "uppercase",
                          border: "1px solid hsl(350 70% 50% / 0.2)"
                        }}>
                          Falhou
                        </span>
                      )}
                    </div>
                  </div>

                  {(() => {
                    const isExpanded = expandedLogIds.includes(log.id);
                    const isLong = log.message.length > 150;
                    const displayMsg = isLong && !isExpanded ? log.message.slice(0, 150) + "..." : log.message;
                    return (
                      <div>
                        <p style={{
                          margin: 0,
                          fontSize: "0.9rem",
                          color: "hsl(var(--fg))",
                          background: "hsl(var(--fg) / 0.02)",
                          padding: "0.75rem 1rem",
                          borderRadius: "10px",
                          border: "1px solid hsl(var(--border)/0.5)",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                          overflowWrap: "break-word"
                        }}>
                          {displayMsg}
                        </p>
                        {isLong && (
                          <button
                            type="button"
                            onClick={() => setExpandedLogIds(prev =>
                              isExpanded ? prev.filter(x => x !== log.id) : [...prev, log.id]
                            )}
                            style={{ marginTop: "0.35rem", background: "none", border: "none", cursor: "pointer", color: "hsl(var(--p))", fontSize: "0.78rem", fontWeight: 600, padding: 0 }}
                          >
                            {isExpanded ? "Ver menos ▲" : "Ver mais ▼"}
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem", color: "hsl(var(--fg2)/0.6)", flexWrap: "wrap", gap: "0.5rem" }}>
                    <span>
                      {formattedDate} às {formattedTime}
                      {log.messageId && <span style={{ marginLeft: "0.5rem" }}>· ID: {log.messageId}</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleGoToMessages()}
                      style={{
                        background: "hsl(var(--p)/0.08)",
                        border: "1px solid hsl(var(--p)/0.2)",
                        borderRadius: "999px",
                        padding: "0.25rem 0.75rem",
                        cursor: "pointer",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        color: "hsl(var(--p))",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.3rem"
                      }}
                    >
                      <Send size={11} /> Ver em Mensagens
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", marginTop: "1.75rem" }}>
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{
                  display: "flex", alignItems: "center", gap: "0.35rem",
                  padding: "0.55rem 1.1rem",
                  borderRadius: "999px",
                  border: "1.5px solid hsl(var(--p)/0.2)",
                  background: "transparent",
                  color: "hsl(var(--p))",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  cursor: currentPage === 1 ? "not-allowed" : "pointer",
                  opacity: currentPage === 1 ? 0.35 : 1,
                  transition: "opacity 0.2s",
                }}
              >
                ‹ Anteriores
              </button>
              <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", fontWeight: 600, whiteSpace: "nowrap" }}>
                Página {currentPage} de {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{
                  display: "flex", alignItems: "center", gap: "0.35rem",
                  padding: "0.55rem 1.1rem",
                  borderRadius: "999px",
                  border: "1.5px solid hsl(var(--p)/0.2)",
                  background: "transparent",
                  color: "hsl(var(--p))",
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
          </>
        );
      })()}
    </>
  );
}
