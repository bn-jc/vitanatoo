"use client";
import React from "react";
import { type Guest } from "@/lib/invitations";
import { countPeople, headcountStats } from "@/lib/guests/headcount";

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
  const stats = headcountStats(countPeople(guests), "Total Convidados");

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
