"use client";
import React from "react";
import { Check, Calendar, Trash2, X } from "lucide-react";

interface GuestBulkBarProps {
  selectedCount: number;
  onConfirmStatus: (status: "CONFIRMED" | "PENDING") => void;
  onDelete: () => void;
  onClear: () => void;
}

export default function GuestBulkBar({
  selectedCount,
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
