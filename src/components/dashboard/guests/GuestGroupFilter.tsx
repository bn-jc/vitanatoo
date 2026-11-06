"use client";
import React from "react";
import { Settings2 } from "lucide-react";
import type { Guest, GuestGroup } from "@/lib/invitations";
import { UNGROUPED_FILTER, UNGROUPED_LABEL, matchesGroupFilter } from "@/lib/guests/groups";
import { peopleComing } from "@/lib/guests/attending";

interface GuestGroupFilterProps {
  guests: Guest[];
  groups: GuestGroup[];
  groupFilter: string;
  setGroupFilter: (filter: string) => void;
  onManageGroups: () => void;
}

/** People (not invitations) confirmed/total for guests passing `filter`. */
function headcount(guests: Guest[], filter: string) {
  let total = 0;
  let confirmed = 0;
  for (const g of guests) {
    if (!matchesGroupFilter(g, filter)) continue;
    total += g.count;
    if (g.status === "CONFIRMED") confirmed += peopleComing(g);
  }
  return { total, confirmed };
}

/**
 * One pill per guest group — clicking filters the list to that group, and
 * each pill shows how many of its people have confirmed. "Sem grupo" only
 * appears while someone is still ungrouped, as a nudge to finish sorting.
 */
export default function GuestGroupFilter({
  guests,
  groups,
  groupFilter,
  setGroupFilter,
  onManageGroups,
}: GuestGroupFilterProps) {
  const ungrouped = headcount(guests, UNGROUPED_FILTER);
  const pills = [
    { key: "ALL", label: "Todos", ...headcount(guests, "ALL") },
    ...groups.map((g) => ({ key: g.id, label: g.name, ...headcount(guests, g.id) })),
    ...(groups.length > 0 && ungrouped.total > 0 ? [{ key: UNGROUPED_FILTER, label: UNGROUPED_LABEL, ...ungrouped }] : []),
  ];

  return (
    <div
      role="group"
      aria-label="Filtrar por grupo"
      className="guest-group-filter"
      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}
    >
      {groups.length > 0 && pills.map((p) => {
        const active = groupFilter === p.key;
        return (
          <button
            key={p.key}
            type="button"
            aria-pressed={active}
            onClick={() => setGroupFilter(p.key)}
            title={`${p.confirmed} de ${p.total} pessoas confirmadas`}
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.4rem", maxWidth: "100%",
              padding: "0.4rem 0.85rem", borderRadius: "999px", cursor: "pointer",
              fontSize: "0.82rem", fontWeight: 600, fontFamily: "inherit",
              border: `1px solid ${active ? "hsl(var(--p))" : "hsl(var(--border))"}`,
              background: active ? "hsl(var(--p)/0.12)" : "hsl(var(--card))",
              color: active ? "hsl(var(--p))" : p.key === UNGROUPED_FILTER ? "hsl(var(--fg2))" : "hsl(var(--fg))",
              fontStyle: p.key === UNGROUPED_FILTER ? "italic" : undefined,
            }}
          >
            <span style={{ overflowWrap: "anywhere", textAlign: "left" }}>{p.label}</span>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: active ? undefined : "hsl(var(--fg2))", whiteSpace: "nowrap", fontStyle: "normal" }}>
              {p.confirmed}/{p.total}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onManageGroups}
        className="btn btn-ghost"
        style={{ fontSize: "0.82rem", padding: "0.4rem 0.85rem" }}
        title="Separe os convidados em grupos (ex.: Família da Noiva, Amigos) para filtrar e imprimir por grupo"
      >
        <Settings2 size={14} /> {groups.length > 0 ? "Gerir grupos" : "Criar grupos"}
      </button>
    </div>
  );
}
