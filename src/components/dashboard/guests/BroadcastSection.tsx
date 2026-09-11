"use client";
import React, { useState, useRef, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  MessageSquare,
  Search,
  Download,
  Phone,
  Eye,
  X,
  Check,
  ChevronRight,
  Send,
  Loader2,
} from "lucide-react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/layout";
import {
  getMessagePreview,
  openWhatsAppShare,
  openSMSShare,
  logSentMessage,
  type Guest,
} from "@/lib/invitations";
import { generateSlugPath } from "@/lib/slug";
import { useToast } from "@/components/ui/Toast";
import { RECOMMENDATIONS_BY_TYPE } from "@/lib/whatsapp-templates";
import { parseWhatsAppFormat } from "@/lib/parseWhatsAppFormat";

const getStatusConfig = (status: string) => {
  switch (status) {
    case "CONFIRMED":
      return {
        label: "Confirmado",
        color: "hsl(145 60% 50%)",
        border: "1px solid hsl(145 60% 50% / 0.2)",
        bg: "hsl(145 60% 50% / 0.06)",
        shadow: "rgba(34, 197, 94, 0.05)",
      };
    case "DECLINED":
      return {
        label: "Recusado",
        color: "hsl(350 70% 50%)",
        border: "1px solid hsl(350 70% 50% / 0.2)",
        bg: "hsl(350 70% 50% / 0.06)",
        shadow: "rgba(239, 68, 68, 0.05)",
      };
    default:
      return {
        label: "Pendente",
        color: "hsl(var(--p))",
        border: "1px solid hsl(var(--p) / 0.2)",
        bg: "hsl(var(--p) / 0.06)",
        shadow: "rgba(139, 92, 246, 0.05)",
      };
  }
};

export default function BroadcastSection() {
  const { id } = useParams<{ id: string }>();
  const { success, error } = useToast();
  const {
    inv,
    guests,
    sharedGuestIds,
    waTemplate,
    setWaTemplate,
    nudgeTemplate,
    setNudgeTemplate,
    infoTemplate,
    setInfoTemplate,
    markAsShared,
    unmarkAsShared,
    loadLogs,
  } = useGuestContext();

  const [broadcastFilter, setBroadcastFilter] = useState<
    "NOT_SENT" | "NUDGE" | "CONFIRMED" | "ALL"
  >("NOT_SENT");
  const [broadcastSearchTerm, setBroadcastSearchTerm] = useState("");
  const [queueIndex, setQueueIndex] = useState(0);
  const [showTemplateDrawer, setShowTemplateDrawer] = useState(false);
  const [sentOverlayGuestId, setSentOverlayGuestId] = useState<string | null>(
    null
  );
  const [swipeHintShown, setSwipeHintShown] = useState(false);
  const [autoAdvanceCountdown, setAutoAdvanceCountdown] = useState<number | null>(
    null
  );
  const [confettiGuestId, setConfettiGuestId] = useState<string | null>(null);
  const [sendingSMS, setSendingSMS] = useState(false);

  const [wizardCategory, setWizardCategory] = useState("formal");
  const [wizardTemplateIndex, setWizardTemplateIndex] = useState(0);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const activeQueueLengthRef = useRef(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hintShown = localStorage.getItem("vitanatoo_swipe_hint_shown");
      if (hintShown) setSwipeHintShown(true);
    }
  }, []);

  const handleBroadcastFilterChange = (filter: typeof broadcastFilter) => {
    setBroadcastFilter(filter);
    setQueueIndex(0);
    setAutoAdvanceCountdown(null);
    const activeRecs =
      RECOMMENDATIONS_BY_TYPE[filter] || RECOMMENDATIONS_BY_TYPE.NOT_SENT;
    if (!activeRecs.some((c) => c.id === wizardCategory)) {
      setWizardCategory(activeRecs[0]?.id || "formal");
    }
    setWizardTemplateIndex(0);
  };

  const activeQueue = React.useMemo(() => {
    let queue: Guest[] = [];
    if (broadcastFilter === "NOT_SENT") {
      queue = guests.filter(
        (g) =>
          g.status?.toUpperCase() === "PENDING" &&
          !sharedGuestIds.includes(g.id)
      );
    } else if (broadcastFilter === "NUDGE") {
      queue = guests.filter(
        (g) =>
          g.status?.toUpperCase() === "PENDING" && sharedGuestIds.includes(g.id)
      );
    } else if (broadcastFilter === "CONFIRMED") {
      queue = guests.filter((g) => g.status?.toUpperCase() === "CONFIRMED");
    } else if (broadcastFilter === "ALL") {
      queue = guests;
    }

    if (broadcastSearchTerm.trim()) {
      const term = broadcastSearchTerm.toLowerCase();
      queue = queue.filter(
        (g) =>
          g.name.toLowerCase().includes(term) ||
          (g.phone && g.phone.includes(term))
      );
    }
    return queue;
  }, [guests, sharedGuestIds, broadcastFilter, broadcastSearchTerm]);

  useEffect(() => {
    if (activeQueue.length > 0 && queueIndex >= activeQueue.length) {
      setQueueIndex(activeQueue.length - 1);
    }
  }, [activeQueue.length, queueIndex]);

  useEffect(() => {
    activeQueueLengthRef.current = activeQueue.length;
  }, [activeQueue]);

  useEffect(() => {
    if (autoAdvanceCountdown === null) return;
    if (autoAdvanceCountdown === 0) {
      setQueueIndex((prev) =>
        Math.min(prev + 1, Math.max(0, activeQueueLengthRef.current - 1))
      );
      setAutoAdvanceCountdown(null);
      return;
    }
    const timer = setTimeout(() => {
      setAutoAdvanceCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoAdvanceCountdown]);

  if (!inv) return null;

  const currentGuest = activeQueue[queueIndex] || null;

  const startAutoAdvance = () => setAutoAdvanceCountdown(3);
  const cancelAutoAdvance = () => setAutoAdvanceCountdown(null);

  const getBroadcastMessage = (g: Guest) => {
    let message = waTemplate;
    if (broadcastFilter === "NUDGE") {
      message = nudgeTemplate;
    } else if (broadcastFilter === "CONFIRMED") {
      message = infoTemplate;
    } else if (broadcastFilter === "ALL") {
      const isSent = sharedGuestIds.includes(g.id);
      if (g.status === "CONFIRMED") {
        message = infoTemplate;
      } else if (isSent) {
        message = nudgeTemplate;
      } else {
        message = waTemplate;
      }
    }
    return getMessagePreview(message, g.name, id, g.id, window.location.origin);
  };

  const handleBroadcastWhatsAppShare = (g: Guest) => {
    const message = getBroadcastMessage(g);
    openWhatsAppShare({ phone: g.phone || "", message });

    markAsShared(g.id);
    setConfettiGuestId(g.id);
    setSentOverlayGuestId(g.id);
    setTimeout(() => {
      setConfettiGuestId(null);
      setSentOverlayGuestId(null);
    }, 1800);
    startAutoAdvance();

    if (!swipeHintShown) {
      setSwipeHintShown(true);
      localStorage.setItem("vitanatoo_swipe_hint_shown", "1");
    }

    logSentMessage(g.id, "WHATSAPP", message)
      .then(() => {
        loadLogs();
      })
      .catch((err) => console.error("Error logging whatsapp share", err));

    setTimeout(() => {
      success(`✅ Mensagem aberta para ${g.name}!`);
    }, 100);
  };

  const handleBroadcastSMSSend = async (g: Guest) => {
    const message = getBroadcastMessage(g);

    setSendingSMS(true);
    openSMSShare({ phone: g.phone || "", message });

    markAsShared(g.id);
    setConfettiGuestId(g.id);
    setSentOverlayGuestId(g.id);
    setTimeout(() => {
      setConfettiGuestId(null);
      setSentOverlayGuestId(null);
    }, 1800);
    startAutoAdvance();

    if (!swipeHintShown) {
      setSwipeHintShown(true);
      localStorage.setItem("vitanatoo_swipe_hint_shown", "1");
    }

    const ok = await logSentMessage(g.id, "SMS", message);
    setSendingSMS(false);

    if (ok) {
      await loadLogs();
      success(`✅ Mensagem de SMS aberta para ${g.name}!`);
    } else {
      error("Erro ao registar o envio de SMS.");
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;

    const diffX = e.changedTouches[0].clientX - touchStartX.current;
    const diffY = e.changedTouches[0].clientY - touchStartY.current;

    if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0) {
        if (queueIndex > 0) {
          setQueueIndex((prev) => prev - 1);
        }
      } else {
        if (queueIndex < activeQueue.length - 1) {
          setQueueIndex((prev) => prev + 1);
        }
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleExportMassSendingCSV = () => {
    if (activeQueue.length === 0) {
      error("A fila de trabalho está vazia.");
      return;
    }

    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://vitana.rsvp";

    let csvContent = "\uFEFF";
    csvContent += "Nome,Telefone,Link do Convite,Mensagem\n";

    activeQueue.forEach((g) => {
      const path = generateSlugPath(id, g.id);
      const url = `${origin}${path}`;

      let finalMsg = waTemplate;
      if (broadcastFilter === "NUDGE") {
        finalMsg = nudgeTemplate;
      } else if (broadcastFilter === "CONFIRMED") {
        finalMsg = infoTemplate;
      } else if (broadcastFilter === "ALL") {
        const isSent = sharedGuestIds.includes(g.id);
        if (g.status === "CONFIRMED") {
          finalMsg = infoTemplate;
        } else if (isSent) {
          finalMsg = nudgeTemplate;
        } else {
          finalMsg = waTemplate;
        }
      }

      finalMsg = finalMsg
        .replace(/\{\{nome\}\}/g, g.name)
        .replace(/\{\{link\}\}/g, url);

      const escapedName = `"${g.name.replace(/"/g, '""')}"`;
      const escapedPhone = `"${(g.phone || "").replace(/"/g, '""')}"`;
      const escapedUrl = `"${url.replace(/"/g, '""')}"`;
      const escapedMsg = `"${finalMsg.replace(/"/g, '""')}"`;

      csvContent += `${escapedName},${escapedPhone},${escapedUrl},${escapedMsg}\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = downloadUrl;

    const filterLabel =
      broadcastFilter === "NOT_SENT"
        ? "novos_envios"
        : broadcastFilter === "NUDGE"
        ? "lembretes"
        : broadcastFilter === "CONFIRMED"
        ? "confirmados"
        : "todos";

    a.setAttribute("download", `vitana_envio_massa_${filterLabel}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);
    success("Fila de envio exportada com sucesso!");
  };

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
        {/* Category Filter — Horizontal scrollable pill row */}
        {(() => {
          const notSentCount = guests.filter(
            (g) => g.status === "PENDING" && !sharedGuestIds.includes(g.id)
          ).length;
          const nudgeCount = guests.filter(
            (g) => g.status === "PENDING" && sharedGuestIds.includes(g.id)
          ).length;
          const confirmedCount = guests.filter(
            (g) => g.status === "CONFIRMED"
          ).length;
          const allCount = guests.length;
          const totalPending = guests.filter(
            (g) => g.status === "PENDING"
          ).length;
          const sentPendingCount = totalPending - notSentCount;
          const sentAllCount = sharedGuestIds.filter((sid) =>
            guests.some((g) => g.id === sid)
          ).length;

          const cats = [
            {
              id: "NOT_SENT",
              label: "Não Enviados",
              icon: "📩",
              count: notSentCount,
              color: "hsl(var(--p))",
              colorRaw: "hsl(346 87% 62%)",
            },
            {
              id: "NUDGE",
              label: "Lembretes",
              icon: "⏰",
              count: nudgeCount,
              color: "hsl(45 90% 50%)",
              colorRaw: "hsl(45 90% 50%)",
            },
            {
              id: "CONFIRMED",
              label: "Confirmados",
              icon: "🎉",
              count: confirmedCount,
              color: "hsl(145 60% 50%)",
              colorRaw: "hsl(145 60% 50%)",
            },
            {
              id: "ALL",
              label: "Todos",
              icon: "📋",
              count: allCount,
              color: "hsl(200 85% 50%)",
              colorRaw: "hsl(200 85% 50%)",
            },
          ];

          const progressMap: Record<string, { pct: number; label: string }> = {
            NOT_SENT: {
              pct:
                totalPending > 0
                  ? Math.round((sentPendingCount / totalPending) * 100)
                  : allCount > 0
                  ? 100
                  : 0,
              label: `${sentPendingCount}/${totalPending} contactados`,
            },
            NUDGE: {
              pct:
                totalPending > 0
                  ? Math.round((nudgeCount / totalPending) * 100)
                  : 0,
              label: `${nudgeCount}/${totalPending} aguardam`,
            },
            CONFIRMED: {
              pct:
                allCount > 0 ? Math.round((confirmedCount / allCount) * 100) : 0,
              label: `${confirmedCount}/${allCount} confirmados`,
            },
            ALL: {
              pct:
                allCount > 0 ? Math.round((sentAllCount / allCount) * 100) : 0,
              label: `${sentAllCount}/${allCount} contactados`,
            },
          };

          return (
            <div
              style={{
                display: "flex",
                gap: "0.65rem",
                overflowX: "auto",
                paddingBottom: "0.25rem",
              }}
              className="no-scrollbar"
            >
              {cats.map((cat) => {
                const isActive = broadcastFilter === cat.id;
                const prog = progressMap[cat.id];
                const isDone = cat.count === 0 && allCount > 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleBroadcastFilterChange(cat.id as any)}
                    style={{
                      flexShrink: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: "0.35rem",
                      padding: "0.85rem 1.1rem",
                      minWidth: 148,
                      background: isActive ? cat.color : "hsl(var(--card))",
                      border: `1.5px solid ${
                        isActive ? "transparent" : "hsl(var(--border))"
                      }`,
                      borderRadius: "1.1rem",
                      cursor: "pointer",
                      transition: "all 0.22s cubic-bezier(0.4,0,0.2,1)",
                      boxShadow: isActive
                        ? `0 8px 24px ${cat.colorRaw}30`
                        : "none",
                      color: isActive ? "white" : "hsl(var(--fg))",
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        width: "100%",
                      }}
                    >
                      <span style={{ fontSize: "0.82rem", fontWeight: 700 }}>
                        {cat.icon} {cat.label}
                      </span>
                      <span
                        style={{
                          fontSize: "1.2rem",
                          fontWeight: 900,
                          lineHeight: 1,
                          opacity: isActive ? 1 : isDone ? 0.5 : 1,
                        }}
                      >
                        {isDone ? "✅" : cat.count}
                      </span>
                    </div>
                    {/* Mini progress bar */}
                    <div
                      style={{
                        width: "100%",
                        height: 3,
                        background: isActive
                          ? "rgba(255,255,255,0.3)"
                          : "hsl(var(--border))",
                        borderRadius: 999,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${prog.pct}%`,
                          background: isActive ? "white" : cat.color,
                          borderRadius: 999,
                          transition: "width 0.5s ease",
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontSize: "0.6rem",
                        opacity: isActive ? 0.85 : 0.55,
                        fontWeight: 500,
                      }}
                    >
                      {prog.label}
                    </span>
                  </button>
                );
              })}
            </div>
          );
        })()}

        {/* Search Input and Export for Broadcast Queue */}
        <div
          style={{
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
            alignItems: "stretch",
            width: "100%",
          }}
        >
          <div
            className="input-wrap guests-search-container"
            style={{ flex: 1, minWidth: "260px", position: "relative" }}
          >
            <Search
              className="input-icon"
              size={17}
              style={{
                position: "absolute",
                left: "1rem",
                top: "50%",
                transform: "translateY(-50%)",
                color: "hsl(var(--fg2)/0.5)",
                pointerEvents: "none",
              }}
            />
            <input
              type="text"
              placeholder="Procurar convidados na fila de trabalho..."
              className="input"
              value={broadcastSearchTerm}
              onChange={(e) => {
                setBroadcastSearchTerm(e.target.value);
                setQueueIndex(0);
              }}
              style={{
                width: "100%",
                boxSizing: "border-box",
                paddingLeft: "2.75rem",
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleExportMassSendingCSV}
            disabled={activeQueue.length === 0}
            className="btn btn-ghost"
            style={{
              padding: "0.85rem 1.25rem",
              borderRadius: "14px",
              border: "1px solid hsl(var(--border))",
              fontSize: "0.88rem",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "hsl(var(--card))",
              color: "hsl(var(--fg))",
              cursor: activeQueue.length === 0 ? "not-allowed" : "pointer",
              opacity: activeQueue.length === 0 ? 0.5 : 1,
              height: "100%",
            }}
            title="Descarregar lista em formato CSV para envio em massa"
          >
            <Download size={16} /> Exportar Fila (CSV)
          </button>
        </div>

        {/* Template Editor — Trigger Button */}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={() => setShowTemplateDrawer(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.65rem 1.25rem",
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "999px",
              fontSize: "0.85rem",
              fontWeight: 700,
              color: "hsl(var(--p))",
              cursor: "pointer",
              transition: "all 0.2s",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <MessageSquare size={15} /> Editar Modelo de Mensagem
          </button>
        </div>

        {/* Template Drawer Overlay */}
        {showTemplateDrawer && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 300,
              background: "rgba(0,0,0,0.55)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowTemplateDrawer(false);
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: 720,
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "2rem 2rem 0 0",
                padding: "2rem",
                maxHeight: "90vh",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "1.5rem",
                boxShadow: "0 -20px 60px rgba(0,0,0,0.3)",
                animation: "drawerSlideUp 0.3s cubic-bezier(0.4,0,0.2,1) both",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 4,
                  background: "hsl(var(--border))",
                  borderRadius: 999,
                  alignSelf: "center",
                  marginTop: "-0.5rem",
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <MessageSquare size={18} style={{ color: "hsl(var(--p))" }} />
                  <h4 style={{ margin: 0, fontWeight: 700, fontSize: "1rem" }}>
                    Modelo de Mensagem Ativo
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTemplateDrawer(false)}
                  style={{
                    background: "hsl(var(--card2))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "50%",
                    width: "2.25rem",
                    height: "2.25rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "hsl(var(--fg2))",
                  }}
                >
                  ✕
                </button>
              </div>

              {/* AI Recommender */}
              {(() => {
                const activeRecs =
                  RECOMMENDATIONS_BY_TYPE[broadcastFilter] ||
                  RECOMMENDATIONS_BY_TYPE.NOT_SENT;
                const catObj =
                  activeRecs.find((c) => c.id === wizardCategory) || activeRecs[0];
                const currentTemplate =
                  catObj.templates[wizardTemplateIndex] || catObj.templates[0];
                const previewGuestName = currentGuest?.name || "Maria Silva";
                const previewGuestPath = currentGuest
                  ? generateSlugPath(id, currentGuest.id)
                  : null;
                const previewGuestLink = previewGuestPath
                  ? `${
                      typeof window !== "undefined"
                        ? window.location.origin
                        : "vitanatoo.rsvp"
                    }${previewGuestPath}`
                  : "vitanatoo.rsvp/convite/exemplo";
                const previewText = currentTemplate
                  .replace(/\{\{nome\}\}/g, previewGuestName)
                  .replace(/\{\{link\}\}/g, previewGuestLink);

                return (
                  <div
                    style={{
                      background: "hsl(var(--bg2))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "1.25rem",
                      padding: "1.25rem",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "0.75rem",
                        flexWrap: "wrap",
                        gap: "0.5rem",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          color: "hsl(var(--p))",
                        }}
                      >
                        <span>🪄</span> Assistente Inteligente
                      </span>
                      <span
                        style={{
                          background:
                            "linear-gradient(135deg, hsl(145 60% 50% / 0.15) 0%, hsl(145 60% 50% / 0.05) 100%)",
                          color: "hsl(145 60% 50%)",
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          padding: "0.15rem 0.5rem",
                          borderRadius: "2rem",
                          border: "1px solid hsl(145 60% 50% / 0.2)",
                        }}
                      >
                        Recomendado
                      </span>
                    </div>
                    {/* Tone Pills */}
                    <div
                      style={{
                        display: "flex",
                        gap: "0.5rem",
                        overflowX: "auto",
                        paddingBottom: "0.5rem",
                        marginBottom: "1rem",
                      }}
                      className="no-scrollbar"
                    >
                      {activeRecs.map((cat) => {
                        const isSel = catObj.id === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setWizardCategory(cat.id);
                              setWizardTemplateIndex(0);
                            }}
                            style={{
                              background: isSel ? "hsl(var(--fg))" : "hsl(var(--card))",
                              color: isSel ? "hsl(var(--bg))" : "hsl(var(--fg))",
                              border:
                                "1px solid " +
                                (isSel ? "hsl(var(--fg))" : "hsl(var(--border))"),
                              borderRadius: "2rem",
                              padding: "0.4rem 0.8rem",
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.3rem",
                              whiteSpace: "nowrap",
                              transition: "all 0.2s",
                            }}
                          >
                            <span>{cat.icon}</span>
                            <span>{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {/* WA Bubble preview */}
                    <div
                      style={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "1rem",
                        padding: "1rem",
                        marginBottom: "0.75rem",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "0.65rem",
                          fontWeight: 700,
                          color: "hsl(var(--fg2))",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          marginBottom: "0.5rem",
                        }}
                      >
                        Pré-visualização WhatsApp
                      </div>
                      <div
                        style={{
                          background: "hsl(var(--border)/0.2)",
                          alignSelf: "flex-start",
                          maxWidth: "90%",
                          padding: "0.75rem 1rem",
                          borderRadius: "0.75rem 0.75rem 0.75rem 0",
                          fontSize: "0.8rem",
                          lineHeight: 1.4,
                          color: "hsl(var(--fg))",
                          border: "1px solid hsl(var(--border)/0.5)",
                        }}
                      >
                        {previewText.split("\n").map((line, idx) => {
                          const parts = line.split(/\*(.*?)\*/g);
                          return (
                            <div key={idx}>
                              {parts.map((part, pIdx) =>
                                pIdx % 2 === 1 ? (
                                  <strong key={pIdx}>{part}</strong>
                                ) : (
                                  part
                                )
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {/* Controls */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "0.5rem",
                      }}
                    >
                      <div style={{ display: "flex", gap: "0.3rem" }}>
                        {catObj.templates.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setWizardTemplateIndex(idx)}
                            style={{
                              border: "none",
                              background:
                                wizardTemplateIndex === idx
                                  ? "hsl(var(--p))"
                                  : "hsl(var(--border))",
                              width: "2rem",
                              height: "0.4rem",
                              borderRadius: "1rem",
                              cursor: "pointer",
                              padding: 0,
                              transition: "all 0.2s",
                            }}
                          />
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                        {catObj.templates.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setWizardTemplateIndex(
                                (prev) => (prev + 1) % catObj.templates.length
                              )
                            }
                            style={{
                              background: "transparent",
                              border: "none",
                              color: "hsl(var(--fg))",
                              fontSize: "0.72rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.25rem",
                            }}
                          >
                            🔄 Outra
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              broadcastFilter === "NOT_SENT" ||
                              broadcastFilter === "ALL"
                            )
                              setWaTemplate(currentTemplate);
                            else if (broadcastFilter === "NUDGE")
                              setNudgeTemplate(currentTemplate);
                            else setInfoTemplate(currentTemplate);
                            success("Modelo aplicado!");
                          }}
                          style={{
                            background: "#25D366",
                            color: "#fff",
                            border: "none",
                            borderRadius: "0.5rem",
                            padding: "0.4rem 0.8rem",
                            fontSize: "0.72rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            boxShadow: "0 2px 8px rgba(37,211,102,0.2)",
                            transition: "all 0.2s",
                          }}
                        >
                          🪄 Usar Este
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Manual editor */}
              <div className="field" style={{ margin: 0 }}>
                <label className="label">
                  {broadcastFilter === "NOT_SENT"
                    ? "Texto do Convite Inicial"
                    : broadcastFilter === "NUDGE"
                    ? "Texto do Lembrete de Presença"
                    : broadcastFilter === "CONFIRMED"
                    ? "Texto da Mensagem de Informação"
                    : "Texto do Convite Inicial"}
                </label>
                <textarea
                  className="input"
                  rows={4}
                  style={{
                    borderRadius: "1rem",
                    width: "100%",
                    fontFamily: "var(--font)",
                    resize: "vertical",
                    boxSizing: "border-box",
                  }}
                  value={
                    broadcastFilter === "NOT_SENT"
                      ? waTemplate
                      : broadcastFilter === "NUDGE"
                      ? nudgeTemplate
                      : broadcastFilter === "CONFIRMED"
                      ? infoTemplate
                      : waTemplate
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (
                      broadcastFilter === "NOT_SENT" ||
                      broadcastFilter === "ALL"
                    )
                      setWaTemplate(val);
                    else if (broadcastFilter === "NUDGE") setNudgeTemplate(val);
                    else setInfoTemplate(val);
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <span
                  style={{
                    fontSize: "0.72rem",
                    color: "hsl(var(--fg2))",
                    fontWeight: 500,
                  }}
                >
                  Inserir:
                </span>
                {[
                  { label: "+ Nome", suffix: " {{nome}}" },
                  { label: "+ Link", suffix: " {{link}}" },
                ].map(({ label, suffix }) => (
                  <button
                    key={suffix}
                    type="button"
                    className="btn btn-ghost"
                    style={{
                      padding: "0.4rem 0.8rem",
                      fontSize: "0.75rem",
                      borderRadius: "999px",
                    }}
                    onClick={() => {
                      const val =
                        broadcastFilter === "NOT_SENT" ||
                        broadcastFilter === "ALL"
                          ? waTemplate
                          : broadcastFilter === "NUDGE"
                          ? nudgeTemplate
                          : infoTemplate;
                      if (
                        broadcastFilter === "NOT_SENT" ||
                        broadcastFilter === "ALL"
                      )
                        setWaTemplate(val + suffix);
                      else if (broadcastFilter === "NUDGE")
                        setNudgeTemplate(val + suffix);
                      else setInfoTemplate(val + suffix);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateDrawer(false)}
                className="btn btn-primary"
                style={{ color: "white", width: "100%", marginTop: "0.5rem" }}
              >
                ✓ Confirmar e Fechar
              </button>
            </div>
          </div>
        )}

        {/* Active Queue Card Engine */}
        {activeQueue.length === 0 ? (
          <div
            className="glass"
            style={{
              padding: "3.5rem 2rem",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "1rem",
              overflow: "hidden",
              position: "relative",
            }}
          >
            {broadcastSearchTerm ? (
              <>
                <div
                  style={{
                    width: "4rem",
                    height: "4rem",
                    borderRadius: "50%",
                    background: "hsl(var(--fg2)/0.1)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "hsl(var(--fg2))",
                  }}
                >
                  <Search size={28} />
                </div>
                <h3
                  style={{
                    fontFamily: "var(--serif)",
                    fontSize: "1.5rem",
                    fontWeight: 700,
                  }}
                >
                  Sem resultados
                </h3>
                <p
                  style={{
                    color: "hsl(var(--fg2))",
                    maxWidth: "420px",
                    fontSize: "0.88rem",
                    lineHeight: 1.6,
                    margin: "0 auto",
                  }}
                >
                  Nenhum convidado encontrado na fila com "{broadcastSearchTerm}".
                </p>
              </>
            ) : (
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                {/* Floating confetti particles */}
                {Array.from({ length: 16 }).map((_, i) => {
                  const delay = (i * 0.15).toFixed(2);
                  const left = (5 + i * 6.2).toFixed(1);
                  const size = 6 + (i % 3) * 4;
                  const colors = [
                    "#FFD700",
                    "#FF6B6B",
                    "#25D366",
                    "#4FC3F7",
                    "#A78BFA",
                    "#F472B6",
                  ];
                  const color = colors[i % colors.length];
                  return (
                    <span
                      key={i}
                      style={{
                        position: "absolute",
                        bottom: -20,
                        left: `${left}%`,
                        width: size,
                        height: size,
                        borderRadius: i % 2 === 0 ? "50%" : "2px",
                        background: color,
                        animation: `bubbleUp 3.2s infinite ease-out`,
                        animationDelay: `${delay}s`,
                        opacity: 0,
                        pointerEvents: "none",
                      }}
                    />
                  );
                })}

                <div
                  style={{
                    fontSize: "4rem",
                    lineHeight: 1,
                    animation: "pulse 2.5s infinite ease-in-out",
                    marginBottom: "0.75rem",
                  }}
                >
                  🎉
                </div>
                <h3
                  style={{
                    fontFamily: "var(--serif)",
                    fontSize: "1.7rem",
                    fontWeight: 800,
                  }}
                >
                  Fila Concluída!
                </h3>
                <p
                  style={{
                    color: "hsl(var(--fg2)/0.85)",
                    maxWidth: "440px",
                    fontSize: "0.92rem",
                    lineHeight: 1.65,
                    margin: "0.5rem auto 1.5rem",
                  }}
                >
                  {broadcastFilter === "NOT_SENT" &&
                    "Todos os convidados pendentes receberam o convite inicial. Excelente trabalho! 💌"}
                  {broadcastFilter === "NUDGE" &&
                    "Todos os convidados pendentes foram lembrados. Aguarde pelas confirmações! 🕊️"}
                  {broadcastFilter === "CONFIRMED" &&
                    "Sem convidados confirmados adicionais para contactar neste momento! 🥂"}
                  {broadcastFilter === "ALL" &&
                    "Todos os convidados da lista foram processados com sucesso!"}
                </p>
              </div>
            )}
          </div>
        ) : (
          (() => {
            const current = currentGuest;
            if (!current) return null;

            const path = generateSlugPath(id, current.id);
            const url = `${window.location.origin}${path}`;
            let finalMsg = waTemplate;
            if (broadcastFilter === "NUDGE") {
              finalMsg = nudgeTemplate;
            } else if (broadcastFilter === "CONFIRMED") {
              finalMsg = infoTemplate;
            } else if (broadcastFilter === "ALL") {
              const isSent = sharedGuestIds.includes(current.id);
              if (current.status === "CONFIRMED") {
                finalMsg = infoTemplate;
              } else if (isSent) {
                finalMsg = nudgeTemplate;
              } else {
                finalMsg = waTemplate;
              }
            }
            finalMsg = finalMsg
              .replace(/\{\{nome\}\}/g, current.name)
              .replace(/\{\{link\}\}/g, url);

            return (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr",
                  gap: "1.5rem",
                }}
              >
                <div
                  className="glass queue-card"
                  style={{
                    padding: "2rem",
                    display: "flex",
                    flexDirection: "column",
                    gap: "1.5rem",
                    position: "relative",
                    overflow: "hidden",
                  }}
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                >
                  {/* Sent overlay */}
                  {sentOverlayGuestId === current.id && (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 10,
                        background: "rgba(37,211,102,0.92)",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.75rem",
                        borderRadius: "inherit",
                        animation: "sentOverlayIn 0.25s ease both",
                        backdropFilter: "blur(4px)",
                      }}
                    >
                      <div style={{ fontSize: "3rem" }}>✅</div>
                      <span
                        style={{
                          color: "white",
                          fontWeight: 800,
                          fontSize: "1.2rem",
                          letterSpacing: "0.01em",
                        }}
                      >
                        Enviado!
                      </span>
                      <span
                        style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.85rem" }}
                      >
                        WhatsApp aberto para {current.name}
                      </span>
                    </div>
                  )}

                  {/* Mobile swipe hint overlay */}
                  {!swipeHintShown && activeQueue.length > 1 && (
                    <div
                      className="show-mobile-flex"
                      style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 9,
                        background: "rgba(0,0,0,0.68)",
                        backdropFilter: "blur(4px)",
                        WebkitBackdropFilter: "blur(4px)",
                        display: "none",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white",
                        gap: "0.75rem",
                        borderRadius: "inherit",
                        padding: "1rem",
                        textAlign: "center",
                      }}
                      onClick={() => {
                        setSwipeHintShown(true);
                        localStorage.setItem("vitanatoo_swipe_hint_shown", "1");
                      }}
                    >
                      <div className="swipe-hand-icon" style={{ fontSize: "3rem" }}>
                        👆
                      </div>
                      <span style={{ fontWeight: 800, fontSize: "1.1rem" }}>
                        Deslize para navegar
                      </span>
                      <span
                        style={{
                          color: "rgba(255,255,255,0.8)",
                          fontSize: "0.82rem",
                          maxWidth: "240px",
                          lineHeight: 1.4,
                        }}
                      >
                        Arraste para o lado para avançar ou recuar na fila de
                        convidados.
                      </span>
                      <button
                        type="button"
                        className="btn"
                        style={{
                          background: "white",
                          color: "black",
                          padding: "0.45rem 1.25rem",
                          borderRadius: "999px",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          border: "none",
                          marginTop: "0.5rem",
                        }}
                      >
                        Entendi!
                      </button>
                    </div>
                  )}

                  {/* Header: label + dot-step progress */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.75rem",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        color: "hsl(var(--p))",
                      }}
                    >
                      {broadcastFilter === "NOT_SENT"
                        ? "📩 Novos Envios"
                        : broadcastFilter === "NUDGE"
                        ? "⏰ Lembretes"
                        : broadcastFilter === "CONFIRMED"
                        ? "🎉 Confirmados"
                        : "📋 Todos"}
                    </span>
                    {/* Dot-step indicator */}
                    <div style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
                      {Array.from({ length: Math.min(activeQueue.length, 10) }).map(
                        (_, dotIdx) => {
                          const step =
                            activeQueue.length <= 10
                              ? dotIdx
                              : Math.floor((dotIdx * activeQueue.length) / 10);
                          const isPast =
                            activeQueue.length <= 10
                              ? dotIdx < queueIndex
                              : step < queueIndex;
                          const isCurrent =
                            activeQueue.length <= 10
                              ? dotIdx === queueIndex
                              : dotIdx === 9
                              ? queueIndex >= step
                              : step === queueIndex;
                          return (
                            <div
                              key={dotIdx}
                              style={{
                                width: isCurrent ? 20 : 6,
                                height: 6,
                                borderRadius: 999,
                                background: isCurrent
                                  ? "hsl(var(--p))"
                                  : isPast
                                  ? "hsl(var(--p)/0.4)"
                                  : "hsl(var(--border))",
                                transition: "all 0.3s ease",
                              }}
                            />
                          );
                        }
                      )}
                      <span
                        style={{
                          fontSize: "0.68rem",
                          color: "hsl(var(--fg2))",
                          fontWeight: 600,
                          marginLeft: "0.25rem",
                        }}
                      >
                        {queueIndex + 1}/{activeQueue.length}
                      </span>
                    </div>
                  </div>

                  {/* Thin progress bar */}
                  <div
                    style={{
                      height: 4,
                      width: "100%",
                      background: "hsl(var(--card2))",
                      borderRadius: 999,
                      overflow: "hidden",
                      marginTop: "-0.75rem",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${((queueIndex + 1) / activeQueue.length) * 100}%`,
                        background:
                          "linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))",
                        transition: "width 0.35s ease",
                      }}
                    />
                  </div>

                  {/* Guest Details with Avatar */}
                  <div
                    style={{
                      background: "hsl(var(--card2))",
                      padding: "1.25rem",
                      borderRadius: "1rem",
                      border: "1px solid hsl(var(--border))",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "0.5rem",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          flexWrap: "wrap",
                        }}
                      >
                        {/* Guest avatar */}
                        {(() => {
                          const initials = current.name
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();
                          const hue = current.name
                            .split("")
                            .reduce(
                              (h, c) => (h * 31 + c.charCodeAt(0)) % 360,
                              0
                            );
                          return (
                            <div
                              style={{
                                width: 44,
                                height: 44,
                                borderRadius: "50%",
                                background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 70% 60%))`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "white",
                                fontWeight: 800,
                                fontSize: "1rem",
                                flexShrink: 0,
                                boxShadow: `0 4px 14px hsl(${hue} 65% 55% / 0.35)`,
                              }}
                            >
                              {initials}
                            </div>
                          );
                        })()}
                        <h3 style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }}>
                          {current.name}
                        </h3>
                        {/* RSVP Status Pill */}
                        {(() => {
                          const sc = getStatusConfig(current.status);
                          return (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.3rem",
                                padding: "0.2rem 0.6rem",
                                borderRadius: "999px",
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                background: sc.bg,
                                color: sc.color,
                                border: sc.border,
                                flexShrink: 0,
                              }}
                            >
                              <span
                                style={{
                                  width: 5,
                                  height: 5,
                                  borderRadius: "50%",
                                  background: sc.color,
                                }}
                              />
                              {sc.label}
                            </span>
                          );
                        })()}
                      </div>
                      {/* Sent/Not Sent Badge */}
                      {(() => {
                        const isSent = sharedGuestIds.includes(current.id);
                        return (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.35rem",
                              padding: "0.25rem 0.65rem",
                              borderRadius: "999px",
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              background: isSent
                                ? "hsl(145 60% 50% / 0.12)"
                                : "hsl(var(--fg2)/0.06)",
                              color: isSent ? "hsl(145 60% 45%)" : "hsl(var(--fg2))",
                              border: isSent
                                ? "1px solid hsl(145 60% 50% / 0.2)"
                                : "1px solid hsl(var(--border))",
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: "50%",
                                background: isSent
                                  ? "hsl(145 60% 50%)"
                                  : "hsl(var(--fg2)/0.6)",
                              }}
                            />
                            {isSent ? "Enviado" : "Não Enviado"}
                          </span>
                        );
                      })()}
                    </div>
                    {/* Template in Use Chip */}
                    {(() => {
                      const isSent = sharedGuestIds.includes(current.id);
                      let templateLabel = "📩 Convite Inicial";
                      let templateColor = "hsl(var(--p))";
                      let templateBg = "hsl(var(--p)/0.08)";
                      if (
                        broadcastFilter === "NUDGE" ||
                        (broadcastFilter === "ALL" &&
                          isSent &&
                          current.status !== "CONFIRMED")
                      ) {
                        templateLabel = "⏰ Lembrete de Presença";
                        templateColor = "hsl(45 90% 38%)";
                        templateBg = "hsl(45 90% 55%/0.1)";
                      } else if (
                        broadcastFilter === "CONFIRMED" ||
                        (broadcastFilter === "ALL" &&
                          current.status === "CONFIRMED")
                      ) {
                        templateLabel = "🎉 Mensagem de Confirmados";
                        templateColor = "hsl(145 60% 38%)";
                        templateBg = "hsl(145 60% 50%/0.1)";
                      }
                      return (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.35rem",
                            padding: "0.25rem 0.75rem",
                            background: templateBg,
                            border: `1px solid ${templateColor}40`,
                            borderRadius: "0.5rem",
                            fontSize: "0.7rem",
                            fontWeight: 600,
                            color: templateColor,
                            marginBottom: "0.5rem",
                          }}
                        >
                          <span style={{ fontWeight: 700, opacity: 0.75 }}>
                            Modelo:
                          </span>{" "}
                          {templateLabel}
                        </div>
                      );
                    })()}
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "1rem",
                        fontSize: "0.85rem",
                        color: "hsl(var(--fg2))",
                        alignItems: "center",
                      }}
                    >
                      {current.phone ? (
                        <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                          <Phone size={13} /> {current.phone}
                        </span>
                      ) : (
                        <span style={{ color: "hsl(0 80% 60%)" }}>
                          ⚠️ Sem telemóvel configurado
                        </span>
                      )}
                      <span>
                        👥 {current.count} {current.count === 1 ? "pessoa" : "pessoas"}
                      </span>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                          color: "hsl(var(--p))",
                          fontWeight: 600,
                        }}
                        title={`${current.openedCount ?? 0} visualizações`}
                      >
                        <Eye size={13} /> {current.openedCount ?? 0}{" "}
                        {current.openedCount === 1
                          ? "visualização"
                          : "visualizações"}
                      </span>
                      {/* Preview Link Badge */}
                      <a
                        href={path}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                          color: "hsl(var(--p))",
                          fontWeight: 700,
                          textDecoration: "none",
                          border: "1px solid hsl(var(--p)/0.2)",
                          background: "hsl(var(--p)/0.05)",
                          padding: "0.15rem 0.5rem",
                          borderRadius: "0.5rem",
                          fontSize: "0.78rem",
                        }}
                      >
                        👁️ Ver como Convidado
                      </a>
                    </div>
                  </div>

                  {/* WhatsApp phone mockup */}
                  <div className="field">
                    <label className="label">Antevisão da Mensagem</label>
                    <div
                      style={{
                        background: "#0b141a",
                        borderRadius: "1.25rem",
                        overflow: "hidden",
                        border: "1px solid #2a3942",
                        fontFamily: "var(--font)",
                        boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
                      }}
                    >
                      {/* WA Header Bar */}
                      <div
                        style={{
                          background: "#202c33",
                          padding: "0.65rem 1rem",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          borderBottom: "1px solid #121b22",
                        }}
                      >
                        {(() => {
                          const initials = current.name
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();
                          const hue = current.name
                            .split("")
                            .reduce(
                              (h, c) => (h * 31 + c.charCodeAt(0)) % 360,
                              0
                            );
                          return (
                            <div
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: "50%",
                                background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue +
                                  40) %
                                  360} 70% 60%))`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "white",
                                fontWeight: 800,
                                fontSize: "0.85rem",
                                flexShrink: 0,
                              }}
                            >
                              {initials}
                            </div>
                          );
                        })()}
                        <div>
                          <div
                            style={{
                              color: "#e9edef",
                              fontWeight: 700,
                              fontSize: "0.9rem",
                              lineHeight: 1.2,
                            }}
                          >
                            {current.name}
                          </div>
                          <div
                            style={{
                              color: "#8696a0",
                              fontSize: "0.7rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.25rem",
                            }}
                          >
                            <span
                              style={{
                                width: 6,
                                height: 6,
                                borderRadius: "50%",
                                background: "#25D366",
                              }}
                            />
                            online
                          </div>
                        </div>
                        <div
                          style={{
                            marginLeft: "auto",
                            display: "flex",
                            gap: "1.2rem",
                            color: "#aebac1",
                            fontSize: "1rem",
                          }}
                        >
                          <span>📹</span>
                          <span>📞</span>
                          <span>⋮</span>
                        </div>
                      </div>
                      {/* Chat area with wallpaper pattern */}
                      <div
                        style={{
                          padding: "1.25rem 0.85rem",
                          minHeight: 130,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "flex-end",
                          alignItems: "flex-end",
                          background: "#0b141a",
                          backgroundImage:
                            "radial-gradient(#1f2c34 0.8px, transparent 0.8px), radial-gradient(#1f2c34 0.8px, #0b141a 0.8px)",
                          backgroundSize: "16px 16px",
                          backgroundPosition: "0 0, 8px 8px",
                        }}
                      >
                        <div
                          style={{
                            background: "#005c4b", // WA dark mode outgoing message
                            borderRadius: "0.6rem 0.6rem 0 0.6rem",
                            padding: "0.65rem 0.85rem",
                            maxWidth: "88%",
                            display: "inline-flex",
                            flexDirection: "column",
                            gap: "0.25rem",
                            position: "relative",
                            boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                          }}
                        >
                          {/* Message pointer tail */}
                          <div
                            style={{
                              position: "absolute",
                              right: "-6px",
                              top: 0,
                              width: 0,
                              height: 0,
                              borderStyle: "solid",
                              borderWidth: "0 0 10px 8px",
                              borderColor: "transparent transparent transparent #005c4b",
                            }}
                          />

                          <div
                            style={{
                              whiteSpace: "pre-wrap",
                              lineHeight: 1.5,
                              wordBreak: "break-word",
                              overflowWrap: "break-word",
                              color: "#e9edef",
                              fontSize: "0.86rem",
                            }}
                          >
                            {parseWhatsAppFormat(finalMsg)}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "flex-end",
                              alignItems: "center",
                              gap: "0.15rem",
                              marginTop: "0.1rem",
                            }}
                          >
                            <span style={{ fontSize: "0.6rem", color: "#8696a0", opacity: 0.8 }}>
                              {new Date().toLocaleTimeString("pt-PT", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            <svg viewBox="0 0 16 15" width="13" height="12" fill="none">
                              <path
                                d="M15 3L8.5 9.5L5.5 6.5M11.5 3L8.5 6M2 7.5L5 10.5"
                                stroke="#53bdeb"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Input Mockup */}
                      <div
                        style={{
                          background: "#1f2c34",
                          padding: "0.5rem 0.75rem",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          borderTop: "1px solid #2a3942",
                        }}
                      >
                        <div
                          style={{
                            background: "#2a3942",
                            borderRadius: "999px",
                            padding: "0.4rem 0.75rem",
                            display: "flex",
                            alignItems: "center",
                            flex: 1,
                            gap: "0.65rem",
                            color: "#8696a0",
                            fontSize: "0.85rem",
                          }}
                        >
                          <span style={{ fontSize: "1.1rem", cursor: "default" }}>😊</span>
                          <span
                            style={{
                              flex: 1,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              color: "#8696a0",
                              opacity: 0.85,
                            }}
                          >
                            Mensagem
                          </span>
                          <span
                            style={{
                              transform: "rotate(45deg)",
                              fontSize: "1.05rem",
                              cursor: "default",
                            }}
                          >
                            📎
                          </span>
                          <span style={{ fontSize: "1.1rem", cursor: "default" }}>📷</span>
                        </div>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "50%",
                            background: "#00a884",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "white",
                            fontSize: "0.9rem",
                            flexShrink: 0,
                          }}
                        >
                          🎤
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div
                    className="queue-actions-row"
                    style={{
                      display: "flex",
                      gap: "1rem",
                      flexWrap: "wrap",
                      borderTop: "1px solid hsl(var(--border))",
                      paddingTop: "1.5rem",
                      marginTop: "0.5rem",
                    }}
                  >
                    {/* WhatsApp button with confetti burst */}
                    <div
                      style={{
                        position: "relative",
                        flex: 1,
                        minWidth: "200px",
                        display: "flex",
                        alignItems: "stretch",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleBroadcastWhatsAppShare(current)}
                        className="btn queue-action-btn"
                        style={{
                          background: "#25D366",
                          color: "white",
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                          boxShadow:
                            confettiGuestId === current.id
                              ? "0 4px 28px rgba(37, 211, 102, 0.65)"
                              : "0 4px 14px rgba(37, 211, 102, 0.3)",
                          transition: "box-shadow 0.3s ease",
                        }}
                      >
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                          <path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" />
                          <path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
                        </svg>
                        Enviar pelo WhatsApp
                      </button>
                      {confettiGuestId === current.id &&
                        [
                          { tx: "-45px", ty: "-55px", c: "#FFD700", d: "0s" },
                          { tx: "45px", ty: "-55px", c: "#FF6B6B", d: "0.04s" },
                          { tx: "-60px", ty: "0px", c: "#25D366", d: "0.02s" },
                          { tx: "60px", ty: "0px", c: "#4FC3F7", d: "0.05s" },
                          { tx: "-35px", ty: "48px", c: "#A78BFA", d: "0.01s" },
                          { tx: "35px", ty: "48px", c: "#F472B6", d: "0.03s" },
                          { tx: "0px", ty: "-65px", c: "#34D399", d: "0.02s" },
                          { tx: "0px", ty: "58px", c: "#FB923C", d: "0.04s" },
                        ].map((p, i) => (
                          <span
                            key={i}
                            style={{
                              position: "absolute",
                              left: "50%",
                              top: "50%",
                              width: 9,
                              height: 9,
                              borderRadius: "50%",
                              background: p.c,
                              animation: `confettiBurst 0.75s ease-out ${p.d} forwards`,
                              pointerEvents: "none",
                              ["--tx" as string]: p.tx,
                              ["--ty" as string]: p.ty,
                            }}
                          />
                        ))}
                    </div>

                    {/* SMS button with confetti burst */}
                    <div
                      style={{
                        position: "relative",
                        flex: 1,
                        minWidth: "200px",
                        display: "flex",
                        alignItems: "stretch",
                      }}
                    >
                      <button
                        type="button"
                        disabled={sendingSMS}
                        onClick={() => handleBroadcastSMSSend(current)}
                        className="btn queue-action-btn btn-primary"
                        style={{
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                          boxShadow:
                            confettiGuestId === current.id
                              ? "0 4px 28px hsl(var(--p)/0.65)"
                              : "0 4px 14px hsl(var(--p)/0.3)",
                          transition: "box-shadow 0.3s ease",
                        }}
                      >
                        {sendingSMS ? (
                          <Loader2 className="spin" size={20} />
                        ) : (
                          <Send size={20} />
                        )}
                        Enviar por SMS
                      </button>
                    </div>

                    {sharedGuestIds.includes(current.id) ? (
                      <button
                        type="button"
                        onClick={() => {
                          unmarkAsShared(current.id);
                          success(`${current.name} desmarcado como enviado!`);
                        }}
                        className="btn btn-ghost queue-action-btn"
                        style={{
                          flex: 1,
                          minWidth: "160px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                          color: "hsl(var(--fg2)/0.65)",
                        }}
                      >
                        <X size={16} /> Marcar como Não Enviado
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          markAsShared(current.id);
                          success(`${current.name} marcado como enviado!`);
                          startAutoAdvance();
                        }}
                        className="btn btn-ghost queue-action-btn"
                        style={{
                          flex: 1,
                          minWidth: "160px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.5rem",
                        }}
                      >
                        Marcar como Enviado
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        cancelAutoAdvance();
                        setQueueIndex((prev) =>
                          Math.min(prev + 1, activeQueue.length - 1)
                        );
                      }}
                      disabled={queueIndex >= activeQueue.length - 1}
                      className="btn btn-ghost queue-action-btn"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.4rem",
                        flexShrink: 0,
                        padding: "0.75rem 1.1rem",
                        color: "hsl(var(--fg2))",
                      }}
                      title="Saltar este convidado"
                    >
                      <ChevronRight size={16} /> Saltar
                    </button>
                  </div>

                  {/* Pagination + countdown */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.65rem",
                      marginTop: "0.5rem",
                    }}
                  >
                    {autoAdvanceCountdown !== null && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "0.75rem",
                          padding: "0.45rem 1.25rem",
                          background: "hsl(145 60% 50% / 0.08)",
                          border: "1px solid hsl(145 60% 50% / 0.25)",
                          borderRadius: "999px",
                          fontSize: "0.82rem",
                          fontWeight: 600,
                          color: "hsl(145 60% 38%)",
                        }}
                      >
                        <Check size={14} />
                        <span>Enviado! A avançar em {autoAdvanceCountdown}s...</span>
                        <button
                          type="button"
                          onClick={cancelAutoAdvance}
                          style={{
                            background: "hsl(var(--fg2)/0.1)",
                            border: "1px solid hsl(var(--fg2)/0.2)",
                            borderRadius: "999px",
                            padding: "0.15rem 0.65rem",
                            cursor: "pointer",
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            color: "hsl(var(--fg2))",
                            marginLeft: "0.15rem",
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                    <div
                      className="queue-pagination-row"
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <button
                        type="button"
                        disabled={queueIndex === 0}
                        onClick={() => {
                          cancelAutoAdvance();
                          setQueueIndex((prev) => prev - 1);
                        }}
                        className="btn btn-ghost queue-page-btn"
                        style={{
                          padding: "0.5rem 1rem",
                          fontSize: "0.85rem",
                          borderRadius: "999px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                        }}
                      >
                        Anterior
                      </button>
                      {activeQueue[queueIndex + 1] ? (
                        <span
                          style={{
                            fontSize: "0.72rem",
                            color: "hsl(var(--fg2)/0.7)",
                            fontWeight: 500,
                            textAlign: "center",
                            padding: "0 0.5rem",
                          }}
                        >
                          Próximo:{" "}
                          <strong style={{ color: "hsl(var(--fg))" }}>
                            {activeQueue[queueIndex + 1].name}
                          </strong>
                        </span>
                      ) : (
                        <span
                          style={{
                            fontSize: "0.72rem",
                            color: "hsl(var(--fg2)/0.5)",
                            fontWeight: 500,
                          }}
                        >
                          Último da fila
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={queueIndex >= activeQueue.length - 1}
                        onClick={() => {
                          cancelAutoAdvance();
                          setQueueIndex((prev) => prev + 1);
                        }}
                        className="btn btn-ghost queue-page-btn"
                        style={{
                          padding: "0.5rem 1rem",
                          fontSize: "0.85rem",
                          borderRadius: "999px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.25rem",
                        }}
                      >
                        Seguinte
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </>
  );
}
