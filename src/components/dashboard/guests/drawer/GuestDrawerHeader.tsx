"use client";
import { Eye, UserPlus, X } from "lucide-react";
import { getInitials, avatarColour } from "@/lib/guestAvatar";
import { formatRelativeTime } from "@/lib/date-utils";
import { viewsLabel } from "@/lib/guests/views-label";

interface HeaderGuest {
  name: string;
  openedCount?: number;
  lastOpenedAt?: string | null;
}

/** The drawer's title row: the guest's avatar, name and visits (or "Novo Convidado"), and the close button. */
export default function GuestDrawerHeader({ guest, onClose }: { guest?: HeaderGuest | null; onClose: () => void }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1rem",
      padding: "1.5rem",
      borderBottom: "1px solid hsl(var(--border))",
      flexShrink: 0,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", minWidth: 0 }}>
        {guest ? (
          <div style={{
            width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "0.85rem", fontWeight: 700, color: "white",
            background: avatarColour(guest.name),
          }}>
            {getInitials(guest.name)}
          </div>
        ) : (
          <div style={{
            width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "hsl(var(--p)/0.12)", color: "hsl(var(--p))",
          }}>
            <UserPlus size={18} />
          </div>
        )}
        <div style={{ minWidth: 0 }}>
          <h2 id="guest-drawer-title" style={{ fontSize: "1.15rem", fontWeight: 700, fontFamily: "var(--serif)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {guest ? guest.name : "Novo Convidado"}
          </h2>
          {guest && (
            <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0 0.3rem" }}>
              <Eye size={11} /> <span style={{ whiteSpace: "nowrap" }}>{viewsLabel(guest.openedCount)}</span>
              {guest.lastOpenedAt && <span data-testid="guest-last-opened">· aberto {formatRelativeTime(guest.lastOpenedAt)}</span>}
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar"
        className="btn btn-ghost"
        style={{ padding: "0.5rem", borderRadius: "50%", width: "2.25rem", height: "2.25rem", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <X size={18} />
      </button>
    </div>
  );
}
