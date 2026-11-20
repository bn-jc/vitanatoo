"use client";
import React, { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { getInvitation, getGuests, getTables, getGuestGroups, type Invitation, type Guest, type Table, type GuestGroup } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";
import { formatDate } from "@/lib/date-utils";
import { groupGuestsByGroup, matchesGroupFilter, UNGROUPED_FILTER, UNGROUPED_LABEL } from "@/lib/guests/groups";
import { formatCoupleNames } from "@/lib/couple-names";
import { companionsLine } from "@/lib/companion-names";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";

// overflowWrap lets long names (e.g. a long group name in the Grupo
// column) wrap mid-word rather than push the table past a phone screen.
const thStyle: React.CSSProperties = { textAlign: "left", padding: "0.6rem 0.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.03em", overflowWrap: "anywhere" };
const tdStyle: React.CSSProperties = { padding: "0.6rem 0.5rem", fontSize: "0.95rem", overflowWrap: "anywhere" };

function peopleCount(guests: Guest[]) {
  return guests.reduce((sum, g) => sum + peopleComing(g), 0);
}

function countsLabel(guests: Guest[]) {
  const people = peopleCount(guests);
  return `${guests.length} ${guests.length === 1 ? "convite" : "convites"} · ${people} ${people === 1 ? "pessoa" : "pessoas"}`;
}

/**
 * The door list: only guests who confirmed (the door checks in who's
 * coming, not who was invited). `?groups=<id>,<id>` limits it to those guest groups
 * (UNGROUPED_FILTER for guests with no group) and `?split=1` prints one
 * section per group, each starting on a new page. Both are kept in the URL
 * so a particular list can be bookmarked or reopened.
 */
export default function PrintGuestListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [groups, setGroups] = useState<GuestGroup[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedKeys = (searchParams.get("groups") ?? "").split(",").filter(Boolean);
  const split = searchParams.get("split") === "1";

  const updateUrl = (keys: string[], nextSplit: boolean) => {
    const params = new URLSearchParams();
    if (keys.length > 0) params.set("groups", keys.join(","));
    if (nextSplit) params.set("split", "1");
    const qs = params.toString();
    router.replace(`/dashboard/${id}/guests/print${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  const toggleKey = (key: string) => {
    updateUrl(selectedKeys.includes(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key], split);
  };

  useEffect(() => {
    async function load() {
      if (!id) return;
      // In parallel, not one after another (see the overview page).
      const [user, data, guestsData, tablesData, groupsData] = await Promise.all([
        getCurrentUser(), getInvitation(id as string),
        getGuests(id as string), getTables(id as string), getGuestGroups(id as string),
      ]);
      if (!user) { router.push("/login"); return; }
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      setInv(data);
      setGuests(guestsData.filter((g) => g.status === "CONFIRMED"));
      setTables(tablesData);
      setGroups(groupsData);
      setLoading(false);
    }
    load();
  }, [id, router]);

  if (loading || !inv) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}>
        <Loader2 className="spin" size={32} style={{ color: "#111" }} />
      </div>
    );
  }

  const tableNameById = new Map(tables.map((t) => [t.id, t.name]));
  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));
  // A group deleted since the link was made just drops out of the selection.
  const activeKeys = selectedKeys.filter((k) => k === UNGROUPED_FILTER || groupNameById.has(k));
  const hasUngrouped = guests.some((g) => !g.groupId || !groupNameById.has(g.groupId));
  const selectableKeys = [...groups.map((g) => ({ key: g.id, name: g.name })), ...(hasUngrouped ? [{ key: UNGROUPED_FILTER, name: UNGROUPED_LABEL }] : [])];

  const sortedGuests = [...guests]
    .map((g) => (g.groupId && !groupNameById.has(g.groupId) ? { ...g, groupId: null } : g))
    .filter((g) => activeKeys.length === 0 || activeKeys.some((k) => matchesGroupFilter(g, k)))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-PT"));

  const sections = split
    ? groupGuestsByGroup(sortedGuests, groups)
    : [{ key: "all", name: "", guests: sortedGuests }];
  const listLabel = activeKeys.length === 0
    ? ""
    : ` — ${activeKeys.map((k) => (k === UNGROUPED_FILTER ? UNGROUPED_LABEL : groupNameById.get(k))).join(", ")}`;
  // The group column is only worth its space when the one list mixes groups.
  const showGroupColumn = !split && groups.length > 0 && activeKeys.length !== 1;

  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: "0.35rem 0.8rem", borderRadius: "999px", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer",
    border: `1px solid ${active ? "#111" : "#ccc"}`, background: active ? "#111" : "#fff", color: active ? "#fff" : "#111",
    maxWidth: "100%", overflowWrap: "anywhere", textAlign: "left",
  });

  return (
    <div style={{ minHeight: "100vh", background: "#fff", color: "#111", fontFamily: "var(--font, sans-serif)" }}>
      <style dangerouslySetInnerHTML={{
        __html: `
        @media print {
          .no-print { display: none !important; }
          @page { margin: 1.5cm; }
          thead { display: table-header-group; }
          tr { break-inside: avoid; }
          .print-section + .print-section { break-before: page; }
        }
      `}} />

      <div className="no-print" style={{
        position: "sticky", top: 0, display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "1rem 1.5rem", borderBottom: "1px solid #ddd", background: "#fff", zIndex: 10,
      }}>
        <button
          type="button"
          onClick={() => router.back()}
          style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "none", border: "none", color: "#111", cursor: "pointer", fontSize: "0.9rem" }}
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 1.25rem",
            borderRadius: "999px", border: "none", background: "#111", color: "#fff",
            fontWeight: 700, fontSize: "0.9rem", cursor: "pointer",
          }}
        >
          <Printer size={16} /> Imprimir
        </button>
      </div>

      {groups.length > 0 && (
        <div className="no-print" style={{ maxWidth: 800, margin: "0 auto", padding: "1.25rem 1.5rem 0" }}>
          <div style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: "0.5rem" }}>Que grupos imprimir?</div>
          <div role="group" aria-label="Grupos a imprimir" style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <button type="button" aria-pressed={activeKeys.length === 0} style={chipStyle(activeKeys.length === 0)} onClick={() => updateUrl([], split)}>
              Todos
            </button>
            {selectableKeys.map(({ key, name }) => (
              <button key={key} type="button" aria-pressed={activeKeys.includes(key)} style={chipStyle(activeKeys.includes(key))} onClick={() => toggleKey(key)}>
                {name}
              </button>
            ))}
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.85rem", fontSize: "0.9rem", cursor: "pointer" }}>
            <input type="checkbox" checked={split} onChange={(e) => updateUrl(activeKeys, e.target.checked)} />
            Separar por grupo (cada grupo numa página)
          </label>
        </div>
      )}

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>
          {formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}
        </h1>
        <p style={{ margin: "0.25rem 0 0", color: "#555", fontSize: "0.95rem" }}>
          {formatDate(inv.eventDate)}{inv.location ? ` — ${inv.location}` : ""}
        </p>
        <p style={{ margin: "0.25rem 0 1.5rem", color: "#555", fontSize: "0.85rem" }}>
          Lista de Convidados Confirmados{listLabel} ({countsLabel(sortedGuests)}) — ordenada por nome
        </p>

        {sections.map((section) => (
          <section key={section.key} className="print-section">
            {split && (
              <h2 style={{ fontSize: "1.2rem", fontWeight: 700, margin: "1.5rem 0 0.75rem", display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "0.25rem 1rem" }}>
                <span>{section.name}</span>
                <span style={{ fontSize: "0.85rem", fontWeight: 500, color: "#555" }}>{countsLabel(section.guests)}</span>
              </h2>
            )}
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "2px solid #111" }}>
                  <th style={thStyle}>Nome</th>
                  <th style={thStyle}>Nº Pessoas</th>
                  <th style={thStyle}>Mesa</th>
                  {showGroupColumn && <th style={thStyle}>Grupo</th>}
                </tr>
              </thead>
              <tbody>
                {section.guests.map((g) => (
                  <tr key={g.id} style={{ borderBottom: "1px solid #ddd" }}>
                    <td style={tdStyle}>
                      {g.name}
                      {/* Everyone by name, for checking people in at the door. */}
                      {g.companionNames && (
                        <div data-testid="print-companions" style={{ fontSize: "0.85em", color: "#555", marginTop: "0.15rem" }}>{companionsLine(g.companionNames)}</div>
                      )}
                    </td>
                    <td style={tdStyle}>{isComingWithFewer(g) ? `${peopleComing(g)} de ${g.count}` : g.count}</td>
                    <td style={tdStyle}>{(g.tableId && tableNameById.get(g.tableId)) || "Sem Mesa"}</td>
                    {showGroupColumn && <td style={tdStyle}>{(g.groupId && groupNameById.get(g.groupId)) || "—"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}

        {sortedGuests.length === 0 && (
          <p style={{ color: "#555", padding: "2rem 0", textAlign: "center" }}>
            {guests.length === 0 ? "Ainda não há convidados confirmados." : "Nenhum convidado nos grupos escolhidos."}
          </p>
        )}
      </div>
    </div>
  );
}
