"use client";
import React from "react";
import { Check, Calendar, Trash2, X } from "lucide-react";
import type { GuestGroup } from "@/lib/invitations";
import { UNGROUPED_FILTER, UNGROUPED_LABEL } from "@/lib/guests/groups";

interface GuestBulkBarProps {
  selectedCount: number;
  /** When given (and non-empty), shows a "move to group" picker. */
  groups?: GuestGroup[];
  /** groupId null = remove from any group. */
  onAssignGroup?: (groupId: string | null, groupName: string) => void;
  onConfirmStatus: (status: "CONFIRMED" | "PENDING") => void;
  onDelete: () => void;
  onClear: () => void;
}

export default function GuestBulkBar({
  selectedCount,
  groups = [],
  onAssignGroup,
  onConfirmStatus,
  onDelete,
  onClear,
}: GuestBulkBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "2rem",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 100,
        width: "100%",
        maxWidth: 650,
        padding: "0 1rem",
      }}
    >
      <div
        className="glass bulk-bar-container"
        style={{
          padding: "0.75rem 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "1.5rem",
          boxShadow: "0 25px 60px rgba(0,0,0,0.3)",
          border: `2px solid hsl(var(--p))`,
          borderRadius: "1.5rem",
        }}
      >
        <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
          {selectedCount} convidados selecionados
        </div>
        <div
          className="bulk-bar-actions"
          style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}
        >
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
              style={{
                width: "auto",
                maxWidth: "9rem",
                minWidth: 0,
                padding: "0.45rem 0.75rem",
                fontSize: "0.85rem",
                borderRadius: "0.75rem",
                background: "hsl(var(--bg2))",
                border: "1px solid hsl(var(--border))",
              }}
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
            style={{
              fontSize: "0.85rem",
              background: "hsl(145 60% 50% / 0.1)",
              color: "hsl(145 60% 50%)",
              padding: "0.5rem 1rem",
            }}
            onClick={() => onConfirmStatus("CONFIRMED")}
          >
            <Check size={16} /> <span className="bulk-btn-text">Confirmar</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{
              fontSize: "0.85rem",
              background: "hsl(var(--p) / 0.1)",
              color: "hsl(var(--p))",
              padding: "0.5rem 1rem",
            }}
            onClick={() => onConfirmStatus("PENDING")}
          >
            <Calendar size={16} />{" "}
            <span className="bulk-btn-text">Pendente</span>
          </button>
          <div
            style={{
              width: 1,
              height: 24,
              background: "hsl(var(--border))",
              margin: "0 0.25rem",
            }}
          />
          <button
            type="button"
            className="btn btn-ghost"
            style={{
              fontSize: "0.85rem",
              color: "hsl(var(--error))",
              padding: "0.5rem",
            }}
            onClick={onDelete}
            title="Eliminar selecionados"
          >
            <Trash2 size={16} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: "0.5rem" }}
            onClick={onClear}
            title="Limpar seleção"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
