"use client";
import Link from "next/link";

interface GuestStatsRowProps {
  invitationId: string;
  totalGuests: number;
  confirmed: number;
  pending: number;
  declined: number;
}

export default function GuestStatsRow({ invitationId, totalGuests, confirmed, pending, declined }: GuestStatsRowProps) {
  const stats = [
    { label: "Total Convidados", value: totalGuests, color: "hsl(var(--fg))", filter: "ALL" },
    { label: "Confirmados", value: confirmed, color: "hsl(145 60% 50%)", filter: "CONFIRMED" },
    { label: "Pendentes", value: pending, color: "hsl(45 90% 55%)", filter: "PENDING" },
    { label: "Recusados", value: declined, color: "hsl(0 80% 60%)", filter: "DECLINED" },
  ];

  return (
    <div className="guests-stats-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: "1rem", marginBottom: "2rem" }}>
      {stats.map((s, i) => (
        <Link
          key={i}
          href={`/dashboard/${invitationId}/guests?filter=${s.filter}`}
          style={{ textDecoration: "none", cursor: "pointer" }}
          className="stat-card hover-scale"
        >
          <div className="stat-label">{s.label}</div>
          <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
        </Link>
      ))}
    </div>
  );
}
