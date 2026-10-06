"use client";
import React from "react";
import { Trash2, X } from "lucide-react";
import type { GuestGroup, Table } from "@/lib/invitations";
import Portal from "@/components/ui/Portal";
import { UNGROUPED_FILTER, UNGROUPED_LABEL } from "@/lib/guests/groups";

const NO_TABLE = "__none__";

interface GuestBulkBarProps {
  selectedCount: number;
  /** How many guests the current search/filters show, for "Selecionar todos os N". */
  filteredCount?: number;
  onSelectAllFiltered?: () => void;
  /** When given (and non-empty), shows a "move to group" picker. */
  groups?: GuestGroup[];
  /** groupId null = remove from any group. */
  onAssignGroup?: (groupId: string | null, groupName: string) => void;
  /** When given (and non-empty), shows a "seat at table" picker. */
  tables?: Table[];
  onAssignTable?: (table: Table | null) => void;
  onConfirmStatus: (status: "CONFIRMED" | "PENDING" | "DECLINED") => void;
  onDelete: () => void;
  onClear: () => void;
}

const pickerStyle: React.CSSProperties = {
  width: "auto",
  maxWidth: "9rem",
  minWidth: 0,
  padding: "0.45rem 0.75rem",
  fontSize: "0.85rem",
  fontWeight: 600,
  borderRadius: "0.75rem",
  background: "hsl(var(--bg2))",
  border: "1px solid hsl(var(--border))",
};

/**
 * What can be done to the selected guests at once: their answer, table,
 * group, or removal. Each is a picker that acts as soon as a choice is
 * made (and resets), so it stays one tap however many guests are selected.
 */
export default function GuestBulkBar({
  selectedCount,
  filteredCount,
  onSelectAllFiltered,
  groups = [],
  onAssignGroup,
  tables = [],
  onAssignTable,
  onConfirmStatus,
  onDelete,
  onClear,
}: GuestBulkBarProps) {
  if (selectedCount === 0) return null;
  const canSelectMore = onSelectAllFiltered && filteredCount !== undefined && filteredCount > selectedCount;

  // Portalled: the list sits inside an animated (transformed) wrapper, which
  // would pin a position: fixed bar to the end of the list instead of the
  // bottom of the screen.
  return (
    <Portal>
    <div className="guest-bulk-bar-wrap">
      <div className="glass bulk-bar-container guest-bulk-bar" role="region" aria-label="Ações para os selecionados">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", minWidth: 0 }}>
          <strong style={{ fontSize: "0.95rem" }}>
            {selectedCount === 1 ? "1 selecionado" : `${selectedCount} selecionados`}
          </strong>
          {canSelectMore && (
            <button type="button" className="guest-bulk-link" onClick={onSelectAllFiltered}>
              Selecionar todos os {filteredCount}
            </button>
          )}
          <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem", marginLeft: "auto" }} onClick={onClear} title="Limpar seleção" aria-label="Limpar seleção">
            <X size={16} />
          </button>
        </div>
        <div className="bulk-bar-actions" style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <select
            aria-label="Mudar a resposta"
            className="input"
            value=""
            onChange={(e) => { if (e.target.value) onConfirmStatus(e.target.value as "CONFIRMED" | "PENDING" | "DECLINED"); }}
            style={pickerStyle}
          >
            <option value="">Resposta…</option>
            <option value="CONFIRMED">Confirmado</option>
            <option value="PENDING">Pendente</option>
            <option value="DECLINED">Recusado</option>
          </select>
          {onAssignTable && tables.length > 0 && (
            <select
              aria-label="Sentar na mesa"
              className="input"
              value=""
              onChange={(e) => {
                const value = e.target.value;
                if (!value) return;
                onAssignTable(value === NO_TABLE ? null : tables.find((t) => t.id === value) ?? null);
              }}
              style={pickerStyle}
            >
              <option value="">Mesa…</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
              <option value={NO_TABLE}>Sem mesa</option>
            </select>
          )}
          {onAssignGroup && groups.length > 0 && (
            <select
              aria-label="Mover para grupo"
              title="Mover para grupo"
              className="input"
              value=""
              onChange={(e) => {
                const value = e.target.value;
                if (!value) return;
                if (value === UNGROUPED_FILTER) onAssignGroup(null, UNGROUPED_LABEL);
                else onAssignGroup(value, groups.find((g) => g.id === value)?.name ?? "");
              }}
              style={pickerStyle}
            >
              <option value="">Grupo…</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
              <option value={UNGROUPED_FILTER}>{UNGROUPED_LABEL}</option>
            </select>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ fontSize: "0.85rem", color: "hsl(var(--error))", padding: "0.45rem 0.8rem" }}
            onClick={onDelete}
            title="Eliminar selecionados"
          >
            <Trash2 size={15} /> <span className="bulk-btn-text">Remover</span>
          </button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
