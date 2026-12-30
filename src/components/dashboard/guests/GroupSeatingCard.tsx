"use client";
import React, { useState } from "react";
import { Users, Loader2, Wand2 } from "lucide-react";
import { batchUpdateGuests, saveTable, type Guest, type GuestGroup, type Table } from "@/lib/invitations";
import { countPeople } from "@/lib/guests/headcount";

interface GroupSeatingCardProps {
  invitationId: string;
  guests: Guest[];
  groups: GuestGroup[];
  tables: Table[];
  setGuests: React.Dispatch<React.SetStateAction<Guest[]>>;
  setTables: React.Dispatch<React.SetStateAction<Table[]>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

/** Guests of `groupId` still without a table (who declined needs none). */
export function unseatedInGroup(guests: Guest[], groupId: string): Guest[] {
  return guests.filter((g) => g.groupId === groupId && !g.tableId && g.status !== "DECLINED");
}

/**
 * People are usually seated family by family, so seat a whole group at a
 * table in one go — or let each group get a table of its own. Only guests
 * still without a table move; anyone already seated stays where they are.
 */
export default function GroupSeatingCard({ invitationId, guests, groups, tables, setGuests, setTables, onSuccess, onError }: GroupSeatingCardProps) {
  const [groupId, setGroupId] = useState("");
  const [tableId, setTableId] = useState("");
  const [busy, setBusy] = useState<"seat" | "create" | null>(null);

  const waiting = groupId ? unseatedInGroup(guests, groupId) : [];
  const people = countPeople(waiting).total;
  const groupsWithUnseated = groups.filter((g) => unseatedInGroup(guests, g.id).length > 0);

  const seatGroup = async () => {
    const table = tables.find((t) => t.id === tableId);
    const group = groups.find((g) => g.id === groupId);
    if (!table || !group || waiting.length === 0) return;
    setBusy("seat");
    const ids = waiting.map((g) => g.id);
    try {
      await batchUpdateGuests(invitationId, ids, { action: "table", tableId: table.id });
      setGuests((prev) => prev.map((g) => (ids.includes(g.id) ? { ...g, tableId: table.id } : g)));
      onSuccess(`${group.name}: ${people} ${people === 1 ? "pessoa sentada" : "pessoas sentadas"} na ${table.name}.`);
      setGroupId("");
      setTableId("");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Não foi possível sentar o grupo.");
    } finally {
      setBusy(null);
    }
  };

  const tablePerGroup = async () => {
    setBusy("create");
    let created = 0;
    try {
      for (const group of groupsWithUnseated) {
        const members = unseatedInGroup(guests, group.id);
        const size = countPeople(members).total;
        const table = await saveTable({ invitationId, name: group.name, capacity: Math.max(size, 8) } as Table);
        if (!table) throw new Error(`Não foi possível criar a mesa "${group.name}".`);
        const ids = members.map((g) => g.id);
        await batchUpdateGuests(invitationId, ids, { action: "table", tableId: table.id });
        setTables((prev) => [...prev, table]);
        setGuests((prev) => prev.map((g) => (ids.includes(g.id) ? { ...g, tableId: table.id } : g)));
        created++;
      }
      onSuccess(created === 1 ? "1 mesa criada, com o seu grupo sentado." : `${created} mesas criadas, cada grupo na sua.`);
    } catch (err) {
      onError(`${created > 0 ? `${created} mesa(s) criada(s); ` : ""}${err instanceof Error ? err.message : "Não foi possível criar as mesas."}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="glass group-seating-card">
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <Users size={16} style={{ color: "hsl(var(--p))" }} />
        <h2 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700 }}>Sentar um grupo inteiro</h2>
      </div>
      <div className="group-seating-row">
        <select className="input" aria-label="Grupo" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
          <option value="">Grupo…</option>
          {groups.map((g) => {
            const n = unseatedInGroup(guests, g.id).length;
            return <option key={g.id} value={g.id}>{g.name}{n ? ` (${n} sem mesa)` : " (todos sentados)"}</option>;
          })}
        </select>
        <select className="input" aria-label="Mesa" value={tableId} onChange={(e) => setTableId(e.target.value)} disabled={tables.length === 0}>
          <option value="">{tables.length ? "Mesa…" : "Crie primeiro uma mesa"}</option>
          {tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button type="button" className="btn btn-primary btn-sm" style={{ color: "white" }} onClick={seatGroup} disabled={!groupId || !tableId || waiting.length === 0 || busy !== null}>
          {busy === "seat" ? <Loader2 className="spin" size={15} /> : null} Sentar
        </button>
      </div>
      {groupId && (
        <p className="settings-hint" style={{ margin: 0 }}>
          {waiting.length
            ? `${waiting.length} ${waiting.length === 1 ? "convidado" : "convidados"} (${people} ${people === 1 ? "pessoa" : "pessoas"}) sem mesa vão para a mesa escolhida. Quem já tem mesa fica onde está.`
            : "Todos os convidados deste grupo já têm mesa."}
        </p>
      )}
      {groupsWithUnseated.length > 0 && (
        <button type="button" className="guest-bulk-link" style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: "0.35rem" }} onClick={tablePerGroup} disabled={busy !== null}>
          {busy === "create" ? <Loader2 className="spin" size={13} /> : <Wand2 size={13} />}
          Ou criar uma mesa para cada grupo ({groupsWithUnseated.length})
        </button>
      )}
    </div>
  );
}
