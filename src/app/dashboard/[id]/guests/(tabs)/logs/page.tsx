"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { Search, Loader2, Send, Heart, ArrowLeft, ExternalLink } from "lucide-react";
import { useGuestContext } from "../layout";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function SentMessagesLogsPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const {
    inv,
    sentMessages,
    loadingLogs,
    togglePublish
  } = useGuestContext();

  const [logsSearchTerm, setLogsSearchTerm] = useState("");
  const [logsChannelFilter, setLogsChannelFilter] = useState<"ALL" | "SMS" | "WHATSAPP">("ALL");
  const [expandedLogIds, setExpandedLogIds] = useState<string[]>([]);

  if (!inv) return null;

  const handleResendFromLog = (log: any) => {
    const name = log.guest?.name || "";
    router.push(`/dashboard/${id}/guests/broadcast?resend=${encodeURIComponent(name)}`);
  };

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <Link href={`/dashboard/${id}`} className="btn btn-ghost" style={{ padding: "0.5rem 0.875rem", fontSize: "0.875rem", textDecoration: "none" }}>
              <ArrowLeft size={15} /> <span className="hide-mobile">Painel do Convite</span><span className="show-mobile-inline-block" style={{ display: "none" }}>Voltar</span>
            </Link>
            <div className="hide-mobile" style={{ width: 1, height: 20, background: "hsl(var(--border))" }} />
            <Link href="/dashboard" className="brand hide-mobile" style={{ textDecoration: "none" }}>
              <div className="brand-icon"><Heart fill="white" color="white" size={16} /></div>
              <span className="brand-name" style={{ fontSize: "1.1rem" }}>{inv.brideName} &amp; {inv.groomName}</span>
            </Link>
          </div>
          
          <h2 className="page-title-header hide-mobile" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0, fontFamily: "var(--serif)" }}>
            Histórico de Envio
          </h2>

          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <ThemeToggle />
            <div style={{ width: 1, height: 20, background: "hsl(var(--border))", margin: "0 0.25rem" }} />
            <button
              type="button"
              className="btn btn-ghost" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem" }}
              onClick={() => window.open(`/${inv.slug}/preview`, "_blank")}>
              <ExternalLink size={15} /> <span className="hide-mobile">Ver Convite</span>
            </button>
            <button
              type="button"
              className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.875rem", color: "white", background: inv.status === "PUBLISHED" ? "hsl(145 60% 40%)" : undefined }}
              onClick={togglePublish}>
              {inv.status === "PUBLISHED" ? "✓ Publicado" : "Publicar"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main" style={{ maxWidth: 1000 }}>
        <div className="anim-up">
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

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {filteredLogs.map(log => {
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
                      {log.channel === "WHATSAPP" ? (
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
                      ) : (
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
                      onClick={() => handleResendFromLog(log)}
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
                      <Send size={11} /> Reenviar na Fila
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}
        </div>
      </main>
    </div>
  );
}
