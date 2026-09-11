"use client";
import { Search, Download, MessageSquare } from "lucide-react";

interface BroadcastSearchBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onExport: () => void;
  exportDisabled: boolean;
  onEditTemplate: () => void;
}

export default function BroadcastSearchBar({
  searchTerm,
  onSearchChange,
  onExport,
  exportDisabled,
  onEditTemplate,
}: BroadcastSearchBarProps) {
  return (
    <>
      {/* Search Input and Export for Broadcast Queue */}
      <div
        style={{
          display: "flex",
          gap: "1rem",
          flexWrap: "wrap",
          alignItems: "stretch",
          width: "100%",
        }}
      >
        <div
          className="input-wrap guests-search-container"
          style={{ flex: 1, minWidth: "260px", position: "relative" }}
        >
          <Search
            className="input-icon"
            size={17}
            style={{
              position: "absolute",
              left: "1rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "hsl(var(--fg2)/0.5)",
              pointerEvents: "none",
            }}
          />
          <input
            type="text"
            placeholder="Procurar convidados na fila de trabalho..."
            className="input"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              width: "100%",
              boxSizing: "border-box",
              paddingLeft: "2.75rem",
            }}
          />
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={exportDisabled}
          className="btn btn-ghost"
          style={{
            padding: "0.85rem 1.25rem",
            borderRadius: "14px",
            border: "1px solid hsl(var(--border))",
            fontSize: "0.88rem",
            fontWeight: 600,
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            background: "hsl(var(--card))",
            color: "hsl(var(--fg))",
            cursor: exportDisabled ? "not-allowed" : "pointer",
            opacity: exportDisabled ? 0.5 : 1,
            height: "100%",
          }}
          title="Descarregar lista em formato CSV para envio em massa"
        >
          <Download size={16} /> Exportar Fila (CSV)
        </button>
      </div>

      {/* Template Editor — Trigger Button */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          type="button"
          onClick={onEditTemplate}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.65rem 1.25rem",
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: "999px",
            fontSize: "0.85rem",
            fontWeight: 700,
            color: "hsl(var(--p))",
            cursor: "pointer",
            transition: "all 0.2s",
            boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
          }}
        >
          <MessageSquare size={15} /> Editar Modelo de Mensagem
        </button>
      </div>
    </>
  );
}
