"use client";
import React from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import type { ProgramItem } from "@/lib/invitations";

interface ProgramItemRowProps {
  item: ProgramItem;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
  /** Unset when it's already the first (or last). */
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  /** What the empty title suggests: it depends on the type of event. */
  titleExample: string;
  onFieldChange: (field: "time" | "title" | "location" | "map" | "directions", value: string) => void;
}

export default function ProgramItemRow({
  item, isExpanded, onToggleExpand, onRemove, onMoveUp, onMoveDown, titleExample, onFieldChange,
}: ProgramItemRowProps) {
  return (
    <div
      style={{
        background: "hsl(var(--card2))",
        border: "1px solid hsl(var(--border))",
        borderRadius: "1rem",
        padding: "1rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        transition: "all 0.2s"
      }}
    >
      <div className="program-row-head">
        <input
          type="text"
          className="input input-plain"
          aria-label="Hora"
          style={{ width: "90px", fontWeight: 700, textAlign: "center" }}
          placeholder="10:00"
          value={item.time || ""}
          onChange={e => onFieldChange("time", e.target.value)}
        />
        <input
          type="text"
          className="input input-plain program-row-title"
          aria-label="Momento"
          style={{ fontWeight: 600 }}
          placeholder={titleExample}
          value={item.title || ""}
          onChange={e => onFieldChange("title", e.target.value)}
        />
        <button
          type="button"
          onClick={onToggleExpand}
          className="btn btn-ghost btn-icon"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? "Ocultar detalhes" : "Mostrar detalhes"}
          title={isExpanded ? "Ocultar detalhes" : "Mostrar detalhes"}
        >
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          aria-label={`Remover ${item.title || "momento"}`}
          title="Remover"
          style={{ color: "hsl(var(--error))" }}
          onClick={onRemove}
        >
          <Trash2 size={16} />
        </button>
      </div>

      {isExpanded && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "0.75rem",
            borderTop: "1px solid hsl(var(--border))",
            paddingTop: "0.75rem",
            marginTop: "0.25rem"
          }}
        >
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor={`program-${item.id}-local`} className="label" style={{ fontSize: "0.75rem" }}>Local</label>
            <input id={`program-${item.id}-local`}
              type="text"
              className="input input-plain"
              placeholder="Ex: Catedral de Maputo"
              value={item.location || ""}
              onChange={e => onFieldChange("location", e.target.value)}
            />
          </div>
          <div className="field" style={{ margin: 0 }}>
            <label htmlFor={`program-${item.id}-link-de-localizacao-google`} className="label" style={{ fontSize: "0.75rem" }}>Link de Localização (Google Maps)</label>
            <input id={`program-${item.id}-link-de-localizacao-google`}
              type="text"
              className="input input-plain"
              placeholder="https://maps.google.com/..."
              value={item.map || ""}
              onChange={e => onFieldChange("map", e.target.value)}
            />
          </div>
          <div className="field" style={{ margin: 0, gridColumn: "1 / -1" }}>
            <label htmlFor={`program-${item.id}-como-chegar-opcional`} className="label" style={{ fontSize: "0.75rem" }}>Como chegar (opcional)</label>
            <input id={`program-${item.id}-como-chegar-opcional`}
              type="text"
              className="input input-plain"
              maxLength={140}
              placeholder="Ex: ao lado da escola primária, há estacionamento"
              value={item.directions || ""}
              onChange={e => onFieldChange("directions", e.target.value)}
            />
          </div>
          {(onMoveUp || onMoveDown) && (
            <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!onMoveUp} onClick={onMoveUp}><ArrowUp size={14} /> Mover para cima</button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!onMoveDown} onClick={onMoveDown}><ArrowDown size={14} /> Mover para baixo</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
