"use client";

interface MessagePaginationProps {
  currentPage: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
}

function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: "flex", alignItems: "center", gap: "0.35rem",
        padding: "0.55rem 1.1rem",
        borderRadius: "999px",
        border: "1.5px solid hsl(var(--p)/0.2)",
        background: "transparent",
        color: "hsl(var(--p))",
        fontSize: "0.82rem",
        fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.35 : 1,
        transition: "opacity 0.2s",
      }}
    >
      {children}
    </button>
  );
}

/** "‹ Anteriores · Página N de M · Seguintes ›" under the message list; nothing with a single page. */
export default function MessagePagination({ currentPage, totalPages, onPrevious, onNext }: MessagePaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1rem", marginTop: "0.25rem" }}>
      <PageButton onClick={onPrevious} disabled={currentPage === 1}>‹ Anteriores</PageButton>
      <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", fontWeight: 600, whiteSpace: "nowrap" }}>
        Página {currentPage} de {totalPages}
      </span>
      <PageButton onClick={onNext} disabled={currentPage === totalPages}>Seguintes ›</PageButton>
    </div>
  );
}
