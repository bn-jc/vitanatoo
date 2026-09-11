"use client";
import React from "react";
import { type Guest } from "@/lib/invitations";

interface GuestStatsGridProps {
  guests: Guest[];
  statusFilter: string;
  setStatusFilter: (filter: string) => void;
  setFilterLoading: (loading: boolean) => void;
}

export default function GuestStatsGrid({
  guests,
  statusFilter,
  setStatusFilter,
  setFilterLoading,
}: GuestStatsGridProps) {
  const stats = [
    {
      label: "Total Convidados",
      value: guests.reduce((a, g) => a + g.count, 0),
      color: "hsl(var(--fg))",
      filter: "ALL",
    },
    {
      label: "Confirmados",
      value: guests
        .filter((g) => g.status === "CONFIRMED")
        .reduce((a, g) => a + g.count, 0),
      color: "hsl(145 60% 50%)",
      filter: "CONFIRMED",
    },
    {
      label: "Pendentes",
      value: guests
        .filter((g) => g.status === "PENDING")
        .reduce((a, g) => a + g.count, 0),
      color: "hsl(45 90% 55%)",
      filter: "PENDING",
    },
    {
      label: "Recusados",
      value: guests
        .filter((g) => g.status === "DECLINED")
        .reduce((a, g) => a + g.count, 0),
      color: "hsl(0 80% 60%)",
      filter: "DECLINED",
    },
  ];

  return (
    <div
      className="guests-stats-grid"
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
        gap: "1rem",
        marginBottom: "2.5rem",
      }}
    >
      {stats.map((s, idx) => {
        const isActive = statusFilter === s.filter;
        return (
          <div
            key={idx}
            onClick={() => {
              setFilterLoading(true);
              setStatusFilter(s.filter);
              setTimeout(() => setFilterLoading(false), 300);
            }}
            style={{
              cursor: "pointer",
              border: isActive ? `1.5px solid ${s.color}` : undefined,
              boxShadow: isActive ? `0 0 15px ${s.color}/0.12` : undefined,
            }}
            className="stat-card hover-scale"
          >
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>
              {s.value}
            </div>
          </div>
        );
      })}
    </div>
  );
}
