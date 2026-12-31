"use client";

/** The small arrow under a section that scrolls to the next one. */
export default function ScrollNextButton({ color, onClick }: { color: string; onClick: () => void }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <button
        onClick={onClick}
        className="scroll-btn"
        aria-label="Ver mais detalhes"
        style={{
          display: "flex",
          alignItems: "center",
          opacity: 0.5,
          background: "none",
          border: "none",
          cursor: "pointer",
          color,
          // The arrow keeps its place; the padding makes it easy to tap.
          padding: 13,
          margin: "calc(1.5rem - 13px) 0",
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "float 2s infinite" }}><polyline points="6 9 12 15 18 9"></polyline></svg>
      </button>
    </div>
  );
}
