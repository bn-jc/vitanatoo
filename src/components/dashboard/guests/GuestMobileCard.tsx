"use client";
import React from "react";
import { Eye, Trash2 } from "lucide-react";
import { type Guest, type Table } from "@/lib/invitations";
import GuestPhoneNumbers from "@/components/dashboard/guests/GuestPhoneNumbers";
import { getInitials, getNameHue } from "@/lib/guestAvatar";
import { formatRelativeTime } from "@/lib/date-utils";
import GuestStatusBadge, { type GuestStatus } from "./GuestStatusBadge";
import GuestActionButtons from "./GuestActionButtons";
import GuestGroupChip from "./GuestGroupChip";
import { companionsLine } from "@/lib/companion-names";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";

interface GuestMobileCardProps {
  eventSlug: string;
  g: Guest;
  tables: Table[];
  /** Name of the guest's group, if any. */
  groupName?: string;
  isSelected: boolean;
  isCopied: boolean;
  onSelectToggle: () => void;
  onStatusChange: (status: GuestStatus) => void;
  onDelete: () => void;
  onEdit: () => void;
  onTableChange: (tableId: string) => void;
  onCopyLink: () => void;
  onWhatsAppShare: () => void;
}

export default function GuestMobileCard({
  eventSlug,
  g,
  tables,
  groupName,
  isSelected,
  isCopied,
  onSelectToggle,
  onStatusChange,
  onDelete,
  onEdit,
  onTableChange,
  onCopyLink,
  onWhatsAppShare,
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
          <input
            className="custom-checkbox"
            type="checkbox"
            checked={isSelected}
            aria-label={`Selecionar ${g.name}`}
            onChange={onSelectToggle}
            style={{
              cursor: "pointer",
              touchAction: "manipulation",
              flexShrink: 0,
            }}
          />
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
              background: `linear-gradient(135deg, hsl(${getNameHue(g.name)} 65% 55%), hsl(${(getNameHue(g.name) + 40) % 360} 70% 60%))`,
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
                    fontSize: "0.7rem",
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

        <div style={{ marginLeft: "auto" }}>
          <GuestStatusBadge status={g.status} onChange={onStatusChange} compact />
        </div>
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
            flexWrap: "wrap",
            minWidth: 0,
          }}
        >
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
            title={`${g.openedCount ?? 0} visualizações${g.lastOpenedAt ? `, a última ${formatRelativeTime(g.lastOpenedAt)}` : ""}`}
          >
            <Eye size={12} /> {g.openedCount ?? 0}
            {g.lastOpenedAt && <span data-testid="guest-card-last-opened" style={{ fontWeight: 600 }}> · {formatRelativeTime(g.lastOpenedAt)}</span>}
          </span>

          {tables.length > 0 && (
            <select
              className="input"
              style={{
                padding: "0.25rem 0.5rem",
                height: "auto",
                width: "auto",
                // A long table name would otherwise widen the card past the screen.
                maxWidth: "100%",
                minWidth: 0,
                fontSize: "0.75rem",
                borderRadius: "0.5rem",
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

        <div style={{ display: "flex", gap: "0.4rem" }}>
          <GuestActionButtons
            eventSlug={eventSlug}
            guestSlug={g.slug ?? ""}
            isCopied={isCopied}
            onCopyLink={onCopyLink}
            onWhatsAppShare={onWhatsAppShare}
            compact
          />

          <button
            type="button"
            className="btn btn-ghost"
            style={{
              color: "hsl(var(--error))",
              padding: "0.6rem",
              background: "hsl(var(--error)/0.05)",
              border: "1px solid hsl(var(--error)/0.1)",
              borderRadius: "0.5rem",
              display: "flex",
              alignItems: "center",
            }}
            onClick={onDelete}
            title="Remover convidado"
            aria-label="Remover convidado"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
