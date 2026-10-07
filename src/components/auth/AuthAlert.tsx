import { AlertCircle } from "lucide-react";

/** An error (or info) message above the login and reset forms. */
export default function AuthAlert({
  message,
  type = "error",
}: {
  message: string;
  type?: "error" | "info";
}) {
  return (
    <div
      style={{
        background: type === "error" ? "rgba(248,113,113,0.08)" : "rgba(99,102,241,0.08)",
        color: type === "error" ? "#F87171" : "hsl(var(--p))",
        padding: "1rem 1.25rem",
        borderRadius: "12px",
        marginBottom: "1.5rem",
        display: "flex",
        alignItems: "flex-start",
        gap: "0.75rem",
        fontSize: "0.9rem",
        border: `1px solid ${type === "error" ? "rgba(248,113,113,0.25)" : "hsl(var(--p) / 0.25)"}`,
        fontWeight: 500,
        lineHeight: 1.45,
      }}
    >
      <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "1px" }} />
      <span>{message}</span>
    </div>
  );
}
