"use client";
import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  DndContext, DragOverlay, useDraggable, useDroppable,
  PointerSensor, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { Plus, Trash2, X, Check, Pencil, Search, GripVertical, Users as UsersIcon, ChevronDown, Printer, ArrowRightLeft } from "lucide-react";
import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { isBirthday } from "@/lib/invitation-types";
import { saveTable, deleteTable, saveGuest, type Table, type Guest } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";
import { getInitials, getNameHue } from "@/lib/guestAvatar";
import { useInstance } from "@/lib/InstanceContext";
import { hasPaidTools } from "@/lib/plans";
import PaidPlanNote from "@/components/dashboard/PaidPlanNote";
import GroupSeatingCard from "./GroupSeatingCard";
import { peopleComing, seatsTaken } from "@/lib/guests/attending";
import CountInput from "@/components/ui/CountInput";

/** dropId -> tableId (null = the unassigned pool). Exported for testing. */
export function resolveTableIdFromDropId(dropId: string): string | null {
  return dropId.startsWith("t:") ? dropId.slice(2) : null;
}

/** The question asked before a dragged guest is moved, since a drag is
 * easy to drop in the wrong place by mistake. Exported for testing. */
export function dragMoveDescription(guest: Guest, from: Table | null, to: Table | null): string {
  const where = (t: Table | null) => (t ? t.name : "Sem mesa");
  return `Mover ${guest.name} de "${where(from)}" para "${where(to)}"?`;
}

/** People sitting at a table: not who declined, and only as many as are coming. */
export function seatedCount(tableId: string, guests: Guest[]): number {
  return seatsTaken(guests.filter((g) => g.tableId === tableId));
}

function GuestChip({ guest, dragging, picker }: { guest: Guest; dragging?: boolean; picker?: React.ReactNode }) {
  const hue = getNameHue(guest.name);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        padding: "0.5rem 0.65rem",
        borderRadius: "0.85rem",
        background: dragging ? "hsl(var(--card))" : "hsl(var(--card2)/0.6)",
        border: "1px solid hsl(var(--border))",
        boxShadow: dragging ? "0 12px 30px rgba(0,0,0,0.18)" : "none",
        cursor: "grab",
        touchAction: "none",
        userSelect: "none",
      }}
    >
      <GripVertical size={13} style={{ color: "hsl(var(--fg2)/0.4)", flexShrink: 0 }} />
      <div
        style={{
          width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "0.7rem", fontWeight: 700, color: "white",
          background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue + 40) % 360} 70% 60%))`,
        }}
      >
        {getInitials(guest.name)}
      </div>
      <span style={{ fontSize: "0.85rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
        {guest.name}
      </span>
      {peopleComing(guest) > 1 && (
        <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "hsl(var(--p))", background: "hsl(var(--p)/0.1)", padding: "0.1rem 0.4rem", borderRadius: "999px", flexShrink: 0 }}>
          ×{peopleComing(guest)}
        </span>
      )}
      {picker}
    </div>
  );
}

/** Where a guest can be moved: tap-to-pick alternative to dragging (which
 * is clumsy on a phone, where dragging also fights with scrolling). */
interface SeatProps {
  tables: Table[];
  onMove: (guest: Guest, tableId: string | null) => void;
}

function SeatPicker({ guest, tables, onMove }: { guest: Guest } & SeatProps) {
  return (
    <span
      style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: "0.2rem", flexShrink: 0, fontSize: "0.72rem", fontWeight: 700, color: "hsl(var(--p))", padding: "0.3rem 0.5rem", borderRadius: "0.6rem", background: "hsl(var(--p)/0.08)", cursor: "pointer" }}
      // Keeps a tap on the picker from starting a drag.
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {guest.tableId ? "Mudar" : "Sentar"} <ChevronDown size={11} aria-hidden="true" />
      <select
        aria-label={`Mesa de ${guest.name}`}
        value={guest.tableId ?? ""}
        onChange={(e) => onMove(guest, e.target.value || null)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer", fontSize: 16 }}
      >
        <option value="">Sem mesa</option>
        {tables.map((t) => (
          <option key={t.id} value={t.id}>{t.name}</option>
        ))}
      </select>
    </span>
  );
}

function DraggableGuestChip({ guest, tables, onMove }: { guest: Guest } & SeatProps) {
  // Only fade the source chip while dragging — the DragOverlay below is the
  // thing that follows the cursor. Also translating this node by `transform`
  // would move it in parallel with the overlay, producing a duplicate
  // "ghost" chip trailing the drag.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: guest.id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} style={{ opacity: isDragging ? 0.35 : 1 }}>
      <GuestChip guest={guest} picker={tables.length > 0 ? <SeatPicker guest={guest} tables={tables} onMove={onMove} /> : undefined} />
    </div>
  );
}

function DropZone({ id, children, isEmpty, emptyLabel }: { id: string; children: React.ReactNode; isEmpty: boolean; emptyLabel: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
        minHeight: "4rem",
        borderRadius: "0.85rem",
        padding: isOver ? "0.4rem" : "0",
        background: isOver ? "hsl(var(--p)/0.06)" : "transparent",
        outline: isOver ? "2px dashed hsl(var(--p)/0.4)" : "none",
        outlineOffset: 2,
        transition: "background 0.15s ease",
      }}
    >
      {isEmpty ? (
        <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2)/0.55)", textAlign: "center", padding: "0.75rem", margin: 0 }}>
          {emptyLabel}
        </p>
      ) : children}
    </div>
  );
}

interface TableCardProps extends SeatProps {
  table: Table;
  guestsAtTable: Guest[];
  onDelete: () => void;
  onSave: (patch: { name: string; capacity: number }) => void;
}

function TableCard({ table, guestsAtTable, onDelete, onSave, tables, onMove }: TableCardProps) {
  const [editing, setEditing] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [form, setForm] = useState({ name: table.name, capacity: table.capacity });
  const seated = seatsTaken(guestsAtTable);
  const overCapacity = seated > table.capacity;

  const startEdit = () => {
    setForm({ name: table.name, capacity: table.capacity });
    setEditing(true);
  };

  const submitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave(form);
    setEditing(false);
  };

  return (
    <div className="glass" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
      {editing ? (
        <form onSubmit={submitEdit} style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <input
            className="input" autoFocus value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            style={{ fontWeight: 700 }}
          />
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <CountInput
              className="input" aria-label="Lugares" value={form.capacity}
              onChange={(capacity) => setForm((p) => ({ ...p, capacity }))}
              style={{ width: "5rem" }}
            />
            <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>lugares</span>
            <div style={{ flex: 1 }} />
            <button type="button" className="btn btn-ghost" style={{ padding: "0.5rem" }} onClick={() => setEditing(false)} title="Cancelar">
              <X size={14} />
            </button>
            <button type="submit" className="btn btn-primary" style={{ padding: "0.5rem", color: "white" }} title="Guardar">
              <Check size={14} />
            </button>
          </div>
        </form>
      ) : (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              textAlign: "left",
              color: "inherit",
              flex: 1,
              minWidth: 0,
            }}
            aria-expanded={!collapsed}
            title={collapsed ? "Expandir mesa" : "Colapsar mesa"}
          >
            <ChevronDown
              size={16}
              style={{
                flexShrink: 0,
                color: "hsl(var(--fg2)/0.5)",
                transform: collapsed ? "rotate(-90deg)" : "rotate(0deg)",
                transition: "transform 0.15s ease",
              }}
            />
            <div style={{ minWidth: 0 }}>
              <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.2rem" }}>{table.name}</h3>
              <p style={{ color: overCapacity ? "hsl(var(--error))" : "hsl(var(--fg2))", fontSize: "0.8rem", margin: 0, fontWeight: overCapacity ? 700 : 400 }}>
                {seated} / {table.capacity} lugares
              </p>
            </div>
          </button>
          <div style={{ display: "flex", gap: "0.25rem", flexShrink: 0 }}>
            <button type="button" className="btn btn-ghost" style={{ padding: "0.45rem" }} onClick={startEdit} title="Editar mesa">
              <Pencil size={14} />
            </button>
            <button type="button" className="btn btn-ghost" style={{ color: "hsl(var(--error))", padding: "0.45rem" }} onClick={onDelete} title="Remover mesa">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}

      {!collapsed && (
        <>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "0.4rem" }}>
              <span style={{ fontWeight: 600, color: overCapacity ? "hsl(var(--error))" : "hsl(var(--fg2))" }}>Ocupação</span>
              <span style={{ color: overCapacity ? "hsl(var(--error))" : "hsl(var(--fg2))", fontWeight: overCapacity ? 700 : 500 }}>
                {seated} / {table.capacity}
              </span>
            </div>
            <div style={{ height: 6, borderRadius: 3, background: "hsl(var(--card2))", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${Math.min(100, (seated / table.capacity) * 100)}%`, background: overCapacity ? "hsl(var(--error))" : "hsl(var(--p))", transition: "width 0.2s ease" }} />
            </div>
            {overCapacity && (
              <div style={{ color: "hsl(var(--error))", fontSize: "0.72rem", marginTop: "0.4rem", fontWeight: 700 }}>
                ⚠️ Excedida em {seated - table.capacity} lugar(es)
              </div>
            )}
          </div>

          <DropZone id={`t:${table.id}`} isEmpty={guestsAtTable.length === 0} emptyLabel={"Arraste convidados para aqui, ou use \"Sentar\" ao lado do nome"}>
            {guestsAtTable.map((g) => <DraggableGuestChip key={g.id} guest={g} tables={tables} onMove={onMove} />)}
          </DropZone>
        </>
      )}
    </div>
  );
}

export default function TablesSection() {
  const { id } = useParams<{ id: string }>();
  const { success, error, info } = useToast();
  const { mode } = useInstance();
  const { inv, guests, setGuests, tables, setTables, groups, setConfirmModal } = useGuestContext();

  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", capacity: 10 });
  const [activeGuestId, setActiveGuestId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const unassigned = useMemo(
    () => guests
      .filter((g) => !g.tableId)
      .filter((g) => g.name.toLowerCase().includes(search.toLowerCase())),
    [guests, search]
  );
  const activeGuest = useMemo(() => guests.find((g) => g.id === activeGuestId) ?? null, [guests, activeGuestId]);

  if (!inv) return null;
  const canAddTables = hasPaidTools(mode, inv);

  const handleDragStart = (event: DragStartEvent) => setActiveGuestId(String(event.active.id));

  /** Seats `guest` at `newTableId` (null = no table), optimistically. */
  const moveGuest = async (guest: Guest, newTableId: string | null) => {
    if ((guest.tableId ?? null) === newTableId) return;

    if (newTableId) {
      const table = tables.find((t) => t.id === newTableId);
      if (table) {
        const projected = seatedCount(newTableId, guests) + seatsTaken([guest]);
        if (projected > table.capacity) {
          info(`${table.name} vai ficar com ${projected - table.capacity} lugar(es) a mais que a capacidade.`);
        }
      }
    }

    const previous = guest;
    setGuests((prev) => prev.map((g) => (g.id === guest.id ? { ...g, tableId: newTableId } : g)));

    // null, not undefined (which JSON drops), so moving a guest back to
    // "Sem mesa" actually unseats them. saveGuest throws on failure.
    const saved = await saveGuest({ ...guest, tableId: newTableId }).catch(() => null);
    if (!saved) {
      setGuests((prev) => prev.map((g) => (g.id === guest.id ? previous : g)));
      error(`Não foi possível mover ${guest.name}. Tente novamente.`);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveGuestId(null);
    const { active, over } = event;
    if (!over) return;
    const guest = guests.find((g) => g.id === String(active.id));
    if (!guest) return;
    const newTableId = resolveTableIdFromDropId(String(over.id));
    if ((guest.tableId ?? null) === newTableId) return;
    const findTable = (tableId: string | null | undefined) => tables.find((t) => t.id === tableId) ?? null;
    // Dropping doesn't move anyone until confirmed: a drag (especially on a
    // phone, mid-scroll) easily lands somewhere it wasn't meant to.
    setConfirmModal({
      show: true,
      title: "Mover convidado",
      description: dragMoveDescription(guest, findTable(guest.tableId), findTable(newTableId)),
      confirmText: "Mover",
      icon: ArrowRightLeft,
      tone: "primary",
      onConfirm: () => moveGuest(guest, newTableId),
    });
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    const saved = await saveTable({ invitationId: id as string, name: createForm.name, capacity: createForm.capacity } as Table);
    if (saved) {
      setTables((prev) => [...prev, saved]);
      setCreateForm({ name: "", capacity: 10 });
      setCreating(false);
      success("Mesa criada!");
    } else {
      error("Erro ao criar mesa.");
    }
  };

  const handleSaveTable = async (table: Table, patch: { name: string; capacity: number }) => {
    const saved = await saveTable({ ...table, ...patch });
    if (saved) {
      setTables((prev) => prev.map((t) => (t.id === table.id ? saved : t)));
      success("Mesa atualizada!");
    } else {
      error("Erro ao atualizar mesa.");
    }
  };

  const handleDeleteTable = (table: Table) => {
    setConfirmModal({
      show: true,
      title: "Remover Mesa",
      description: `Tem a certeza que deseja remover "${table.name}"? Os convidados associados ficarão sem mesa.`,
      onConfirm: async () => {
        const ok = await deleteTable(table.id);
        if (ok) {
          setTables((prev) => prev.filter((t) => t.id !== table.id));
          setGuests((prev) => prev.map((g) => (g.tableId === table.id ? { ...g, tableId: null } : g)));
          success("Mesa removida.");
        } else {
          error("Não foi possível remover a mesa. Tente novamente.");
        }
      },
    });
  };

  // The free plan has no tables; one that already has some keeps them to look at.
  if (!canAddTables && tables.length === 0) {
    return (
      <PaidPlanNote invitationId={inv.id}>
        <strong>As mesas fazem parte dos planos pagos.</strong> Com um plano, organiza quem se senta em cada mesa e cada convidado vê a sua no convite.
      </PaidPlanNote>
    );
  }

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      {groups.length > 0 && guests.length > 0 && (
        <GroupSeatingCard
          invitationId={id as string}
          guests={guests}
          groups={groups}
          tables={tables}
          setGuests={setGuests}
          setTables={setTables}
          onSuccess={success}
          onError={error}
        />
      )}
      {tables.length > 0 && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1rem" }}>
          <button
            type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }}
            onClick={() => window.open(`/dashboard/${id}/guests/print-tables`, "_blank")}
            title="Folhas com o nome de cada mesa, para dobrar e pôr em cima das mesas"
          >
            <Printer size={16} /> Nomes das Mesas
          </button>
        </div>
      )}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 300px) 1fr",
          gap: "1.5rem",
          alignItems: "start",
        }}
        className="seating-board-grid"
      >
        <style dangerouslySetInnerHTML={{
          __html: `
          @media (max-width: 860px) {
            .seating-board-grid { grid-template-columns: 1fr !important; }
            .seating-pool { position: static !important; }
          }
        `}} />

        {/* Unassigned pool */}
        <div className="glass seating-pool" style={{ padding: "1.25rem", position: "sticky", top: "1rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem", margin: 0 }}>
              <UsersIcon size={16} style={{ color: "hsl(var(--p))" }} /> Sem Mesa
            </h3>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "hsl(var(--p))", background: "hsl(var(--p)/0.1)", padding: "0.15rem 0.55rem", borderRadius: "999px" }}>
              {unassigned.length}
            </span>
          </div>
          <div className="input-wrap">
            <Search className="input-icon" size={15} />
            <input
              className="input" placeholder="Procurar..." value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: "0.6rem 0.9rem 0.6rem 2.5rem", fontSize: "0.85rem" }}
            />
          </div>
          <DropZone id="unassigned" isEmpty={unassigned.length === 0} emptyLabel={guests.length === 0 ? "Ainda não há convidados." : "🎉 Todos os convidados têm mesa!"}>
            {unassigned.map((g) => <DraggableGuestChip key={g.id} guest={g} tables={tables} onMove={moveGuest} />)}
          </DropZone>
        </div>

        {/* Tables grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.25rem" }}>
          {tables.map((t) => (
            <TableCard
              key={t.id}
              table={t}
              guestsAtTable={guests.filter((g) => g.tableId === t.id)}
              onDelete={() => handleDeleteTable(t)}
              onSave={(patch) => handleSaveTable(t, patch)}
              tables={tables}
              onMove={moveGuest}
            />
          ))}

          {/* Create table card */}
          {creating ? (
            <div className="glass anim-up" style={{ padding: "1.25rem" }}>
              <form onSubmit={handleCreateTable} style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <input
                  className="input" autoFocus placeholder={isBirthday(inv) ? "Ex: Mesa da Família" : "Ex: Mesa dos Noivos"}
                  value={createForm.name}
                  onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
                />
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <CountInput
                    className="input" aria-label="Lugares" value={createForm.capacity}
                    onChange={(capacity) => setCreateForm((p) => ({ ...p, capacity }))}
                    style={{ width: "5rem" }}
                  />
                  <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>lugares</span>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setCreating(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1, color: "white" }}>
                    Criar
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="glass hover-scale"
              style={{
                padding: "1.25rem",
                minHeight: "10rem",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                border: "1px dashed hsl(var(--border))",
                color: "hsl(var(--fg2))",
                cursor: "pointer",
                background: "transparent",
              }}
            >
              <Plus size={22} />
              <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>Nova Mesa</span>
            </button>
          )}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeGuest ? <GuestChip guest={activeGuest} dragging /> : null}
      </DragOverlay>
    </DndContext>
  );
}
