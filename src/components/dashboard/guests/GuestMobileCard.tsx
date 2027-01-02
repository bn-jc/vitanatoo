"use client";
import React from "react";
import { Eye } from "lucide-react";
import { type Guest, type Table } from "@/lib/invitations";
import GuestPhoneNumbers from "@/components/dashboard/guests/GuestPhoneNumbers";
import { getInitials, avatarColour } from "@/lib/guestAvatar";
import { formatRelativeTime } from "@/lib/date-utils";
import { viewsLabel } from "@/lib/guests/views-label";
import GuestStatusBadge, { type GuestStatus } from "./GuestStatusBadge";
import { WhatsAppIcon } from "./GuestTableRow";
import GuestGroupChip from "./GuestGroupChip";
import { companionsLine } from "@/lib/companion-names";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";

interface GuestMobileCardProps {
  g: Guest;
  tables: Table[];
  /** Name of the guest's group, if any. */
  groupName?: string;
  isSelected: boolean;
  onSelectToggle: () => void;
  onStatusChange: (status: GuestStatus) => void;
  onEdit: () => void;
  onTableChange: (tableId: string) => void;
  onSend: () => void;
}

/**
 * A guest on a phone: who, their answer, their table and "Enviar". The rest
 * (the link, seeing the invitation, removing them) is in the drawer a tap
 * opens, so nothing here is small or next to a delete.
 */
export default function GuestMobileCard({
  g,
  tables,
  groupName,
  isSelected,
  onSelectToggle,
  onStatusChange,
  onEdit,
  onTableChange,
  onSend,
}: GuestMobileCardProps) {
  // The first few, so a long party doesn't take over the row.
  const companions = companionsLine(g.companionNames, 3);
  return (
    <div
      className="glass"
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (
          target.closest("input") ||
          target.closest("label") ||
          target.closest("select") ||
          target.closest("button") ||
          target.closest("a")
        ) {
          return;
        }
        onEdit();
      }}
      style={{
        padding: "1.25rem",
        borderRadius: "1.25rem",
        border: `1px solid ${
          isSelected ? "hsl(var(--p)/0.4)" : "hsl(var(--border))"
        }`,
        background: isSelected
          ? "linear-gradient(135deg, hsl(var(--card)), hsl(var(--p)/0.03))"
          : "hsl(var(--card))",
        display: "flex",
        flexDirection: "column",
        gap: "0.85rem",
        position: "relative",
        cursor: "pointer",
      }}
    >
      {/* Wraps when a long name and the status badge don't both fit, moving
          the badge (which never shrinks) to its own line on the right rather
          than past the card's edge. */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "0.5rem 0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
          {/* The label is the 44px target round the box. */}
          <label className="guest-card-check">
            <input
              className="custom-checkbox"
              type="checkbox"
              checked={isSelected}
              aria-label={`Selecionar ${g.name}`}
              onChange={onSelectToggle}
            />
          </label>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "white",
              background: avatarColour(g.name),
            }}
          >
            {getInitials(g.name)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                className="guest-name-btn"
                onClick={onEdit}
                aria-haspopup="dialog"
                aria-label={`Editar ${g.name}`}
                style={{
                  fontWeight: 700,
                  fontSize: "1rem",
                  color: "hsl(var(--fg))",
                  overflowWrap: "anywhere",
                  padding: "2px 0",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                {g.name}
              </button>
              {g.count > 1 && (
                <span
                  style={{
                    background: "hsl(var(--p)/0.1)",
                    color: "hsl(var(--p))",
                    fontSize: "0.75rem",
                    padding: "0.15rem 0.4rem",
                    borderRadius: "999px",
                    fontWeight: 700,
                  }}
                >
                  👥 {isComingWithFewer(g) ? `${peopleComing(g)} de ${g.count}` : `×${g.count}`}
                </span>
              )}
              {groupName && <GuestGroupChip name={groupName} />}
            </div>
            {companions && (
              <span data-testid="guest-card-companions" style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginTop: "0.15rem", overflowWrap: "anywhere" }}>
                {companions}
              </span>
            )}
            {g.phone && (
              <span
                style={{
                  fontSize: "0.8rem",
                  color: "hsl(var(--fg2))",
                  marginTop: "0.15rem",
                }}
              >
                <GuestPhoneNumbers guest={g} />
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
        <GuestStatusBadge status={g.status} onChange={onStatusChange} compact />
        <span
          style={{
            padding: "0.25rem 0.65rem",
            borderRadius: "0.5rem",
            background: g.openedCount
              ? "hsl(var(--p)/0.1)"
              : "hsl(var(--card2))",
            color: g.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2))",
            fontSize: "0.75rem",
            fontWeight: 700,
            border:
              "1px solid " +
              (g.openedCount ? "hsl(var(--p)/0.2)" : "hsl(var(--border))"),
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem",
          }}
          title={`${viewsLabel(g.openedCount)}${g.lastOpenedAt ? `, a última ${formatRelativeTime(g.lastOpenedAt)}` : ""}`}
        >
          <Eye size={12} /> {g.openedCount ?? 0}
          {g.lastOpenedAt && <span data-testid="guest-card-last-opened" style={{ fontWeight: 600 }}> · {formatRelativeTime(g.lastOpenedAt)}</span>}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          borderTop: "1px solid hsl(var(--border)/0.5)",
          paddingTop: "0.75rem",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            flex: 1,
            minWidth: 0,
          }}
        >
          {tables.length > 0 && (
            <select
              className="input"
              style={{
                padding: "0 0.75rem",
                height: 44,
                width: "auto",
                // A long table name would otherwise widen the card past the screen.
                maxWidth: "100%",
                minWidth: 0,
                fontSize: "0.85rem",
                borderRadius: "0.75rem",
                background: "hsl(var(--bg2))",
                border: "1px solid hsl(var(--border))",
                color: "hsl(var(--fg))",
                fontWeight: 500,
              }}
              aria-label="Mesa do convidado"
              value={g.tableId || ""}
              onChange={(e) => onTableChange(e.target.value)}
            >
              <option value="">Sem Mesa</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          className="btn btn-ghost guest-card-send"
          onClick={onSend}
          aria-label={`Enviar por WhatsApp a ${g.name}`}
        >
          <WhatsAppIcon size={17} /> Enviar
        </button>
      </div>
    </div>
  );
}
