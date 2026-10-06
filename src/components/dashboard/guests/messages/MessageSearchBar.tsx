"use client";
import { Search, Download, MessageSquare } from "lucide-react";

interface MessageSearchBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onExport: () => void;
  exportDisabled: boolean;
  exportLabel: string;
  onEditTemplates: () => void;
}

export default function MessageSearchBar({
  searchTerm,
  onSearchChange,
  onExport,
  exportDisabled,
  exportLabel,
  onEditTemplates,
}: MessageSearchBarProps) {
  return (
    <div className="msg-search-bar" style={{ display: "flex", gap: "0.75rem", alignItems: "stretch", width: "100%" }}>
      <div className="input-wrap guests-search-container" style={{ flex: 1, minWidth: 0, position: "relative" }}>
        <Search
          className="input-icon"
          size={17}
          style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2)/0.5)", pointerEvents: "none" }}
        />
        <input
          type="text"
          placeholder="Procurar convidados..."
          className="input"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{ width: "100%", boxSizing: "border-box", paddingLeft: "2.75rem" }}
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
          whiteSpace: "nowrap",
        }}
        title="Descarregar lista em formato CSV para envio manual"
        aria-label={exportLabel}
      >
        <Download size={16} /> <span className="msg-search-btn-text">{exportLabel}</span>
      </button>
      <button
        type="button"
        onClick={onEditTemplates}
        aria-label="Editar mensagens"
        title="Editar o texto das mensagens"
        className="btn"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.85rem 1.25rem",
          background: "hsl(var(--card))",
          border: "1px solid hsl(var(--border))",
          borderRadius: "14px",
          fontSize: "0.85rem",
          fontWeight: 700,
          color: "hsl(var(--p))",
          cursor: "pointer",
          whiteSpace: "nowrap",
        }}
      >
        <MessageSquare size={15} /> <span className="msg-search-btn-text">Editar mensagens</span>
      </button>
    </div>
  );
}
