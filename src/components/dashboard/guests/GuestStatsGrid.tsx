"use client";
import { type Guest } from "@/lib/invitations";
import { countPeople, headcountStats } from "@/lib/guests/headcount";

interface GuestStatsGridProps {
  guests: Guest[];
  statusFilter: string;
  setStatusFilter: (filter: string) => void;
}

/** Headcount tiles (people, counting each guest's party size) that double as
 * the status filter (tap again to see everyone). */
export default function GuestStatsGrid({ guests, statusFilter, setStatusFilter }: GuestStatsGridProps) {
  const stats = headcountStats(countPeople(guests), "Total de Pessoas");

  return (
    <div className="guests-stats-grid" role="group" aria-label="Filtrar por resposta">
      {stats.map((s) => {
        const isActive = statusFilter === s.filter;
        return (
          <button
            key={s.filter}
            type="button"
            aria-pressed={isActive}
            onClick={() => setStatusFilter(isActive && s.filter !== "ALL" ? "ALL" : s.filter)}
            style={{
              border: isActive ? `1.5px solid ${s.color}` : undefined,
              boxShadow: isActive ? `0 0 15px ${s.color}/0.12` : undefined,
            }}
            className="stat-card hover-scale"
          >
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>
              {s.value}
            </div>
          </button>
        );
      })}
    </div>
  );
}
