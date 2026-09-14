"use client";
import type { Guest } from "@/lib/invitations";
import type { BroadcastFilter } from "@/lib/guests/messageTemplates";

interface BroadcastCategoryFilterProps {
  guests: Guest[];
  sharedGuestIds: string[];
  broadcastFilter: BroadcastFilter;
  onFilterChange: (filter: BroadcastFilter) => void;
}

export default function BroadcastCategoryFilter({
  guests,
  sharedGuestIds,
  broadcastFilter,
  onFilterChange,
}: BroadcastCategoryFilterProps) {
  const notSentCount = guests.filter(
    (g) => g.status === "PENDING" && !sharedGuestIds.includes(g.id)
  ).length;
  const nudgeCount = guests.filter(
    (g) => g.status === "PENDING" && sharedGuestIds.includes(g.id)
  ).length;
  const confirmedCount = guests.filter((g) => g.status === "CONFIRMED").length;
  const allCount = guests.length;
  const totalPending = guests.filter((g) => g.status === "PENDING").length;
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
      pct: totalPending > 0 ? Math.round((nudgeCount / totalPending) * 100) : 0,
      label: `${nudgeCount}/${totalPending} aguardam`,
    },
    CONFIRMED: {
      pct: allCount > 0 ? Math.round((confirmedCount / allCount) * 100) : 0,
      label: `${confirmedCount}/${allCount} confirmados`,
    },
    ALL: {
      pct: allCount > 0 ? Math.round((sentAllCount / allCount) * 100) : 0,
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
            onClick={() => onFilterChange(cat.id as BroadcastFilter)}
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
              boxShadow: isActive ? `0 8px 24px ${cat.colorRaw}30` : "none",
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
}
