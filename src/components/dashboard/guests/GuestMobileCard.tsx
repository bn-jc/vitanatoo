"use client";
import React from "react";
import { Eye, Check, Copy, Trash2, ExternalLink } from "lucide-react";
import { type Guest, type Table } from "@/lib/invitations";
import { generateSlugPath } from "@/lib/slug";
import GuestStatusBadge from "./GuestStatusBadge";
import { WhatsAppIcon } from "./GuestTableRow";

interface GuestMobileCardProps {
  g: Guest;
  invitationId: string;
  isPaid: boolean;
  testGuestId: string | undefined;
  tables: Table[];
  isSelected: boolean;
  isCopied: boolean;
  onSelectToggle: () => void;
  onStatusToggle: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onTableChange: (tableId: string) => void;
  onCopyLink: () => void;
  onWhatsAppShare: () => void;
}

export default function GuestMobileCard({
  g,
  invitationId,
  isPaid,
  testGuestId,
  tables,
  isSelected,
  isCopied,
  onSelectToggle,
  onStatusToggle,
  onDelete,
  onEdit,
  onTableChange,
  onCopyLink,
  onWhatsAppShare,
}: GuestMobileCardProps) {
  const isTestGuest = g.id === testGuestId;
  const isAllowedToAccess = isPaid || isTestGuest;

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
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <input
            className="custom-checkbox"
            type="checkbox"
            checked={isSelected}
            onChange={onSelectToggle}
            style={{
              cursor: "pointer",
              touchAction: "manipulation",
              flexShrink: 0,
            }}
          />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontWeight: 700,
                  fontSize: "1rem",
                  color: "hsl(var(--fg))",
                }}
              >
                {g.name}
              </span>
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
                  👥 ×{g.count}
                </span>
              )}
              {!isPaid && isTestGuest && (
                <span
                  style={{
                    background: "hsl(145 60% 50% / 0.15)",
                    color: "hsl(145 60% 45%)",
                    fontSize: "0.68rem",
                    padding: "0.15rem 0.5rem",
                    borderRadius: "999px",
                    fontWeight: 700,
                  }}
                >
                  Teste de Fluxo
                </span>
              )}
            </div>
            {g.phone && (
              <span
                style={{
                  fontSize: "0.8rem",
                  color: "hsl(var(--fg2))",
                  marginTop: "0.15rem",
                }}
              >
                {g.phone}
              </span>
            )}
          </div>
        </div>

        <GuestStatusBadge status={g.status} onClick={onStatusToggle} compact />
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
          }}
        >
          <span
            style={{
              padding: "0.25rem 0.65rem",
              borderRadius: "0.5rem",
              background: "hsl(var(--card2))",
              fontSize: "0.75rem",
              fontWeight: 700,
              border: "1px solid hsl(var(--border))",
            }}
          >
            {g.count} {g.count === 1 ? "pax" : "paxs"}
          </span>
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
            title={`${g.openedCount ?? 0} visualizações`}
          >
            <Eye size={12} /> {g.openedCount ?? 0}
          </span>

          <select
            className="input"
            style={{
              padding: "0.25rem 0.5rem",
              height: "auto",
              width: "auto",
              fontSize: "0.75rem",
              borderRadius: "0.5rem",
              background: "hsl(var(--bg2))",
              border: "1px solid hsl(var(--border))",
              color: "hsl(var(--fg))",
              fontWeight: 500,
            }}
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
        </div>

        <div style={{ display: "flex", gap: "0.4rem" }}>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!isAllowedToAccess}
            style={{
              padding: "0.4rem",
              background: isCopied
                ? "hsl(145 60% 50% / 0.1)"
                : "hsl(var(--bg2))",
              color: isCopied ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "0.5rem",
              display: "flex",
              alignItems: "center",
              opacity: !isAllowedToAccess ? 0.5 : 1,
              cursor: !isAllowedToAccess ? "not-allowed" : "pointer",
            }}
            onClick={onCopyLink}
            title={!isAllowedToAccess ? "Ativação necessária" : "Copiar Link"}
          >
            {isCopied ? <Check size={13} /> : <Copy size={13} />}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!isAllowedToAccess}
            style={{
              padding: "0.4rem",
              background: "hsl(145 60% 50% / 0.08)",
              color: "hsl(145 60% 45%)",
              border: "1px solid hsl(145 60% 50% / 0.2)",
              borderRadius: "0.5rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: !isAllowedToAccess ? 0.5 : 1,
              cursor: !isAllowedToAccess ? "not-allowed" : "pointer",
            }}
            onClick={onWhatsAppShare}
            title={!isAllowedToAccess ? "Ativação necessária" : "WhatsApp"}
          >
            <WhatsAppIcon size={13} />
          </button>

          {!isAllowedToAccess ? (
            <button
              type="button"
              className="btn btn-ghost"
              disabled
              style={{
                padding: "0.4rem",
                background: "hsl(var(--bg2))",
                color: "hsl(var(--fg2))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.5rem",
                display: "flex",
                alignItems: "center",
                opacity: 0.5,
                cursor: "not-allowed",
              }}
              title="Ativação necessária"
            >
              <ExternalLink size={13} />
            </button>
          ) : (
            <a
              href={`${generateSlugPath(invitationId, g.id)}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost"
              style={{
                padding: "0.4rem",
                background: "hsl(var(--bg2))",
                color: "hsl(var(--fg2))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.5rem",
                display: "flex",
                alignItems: "center",
              }}
              title="Ver Convite"
            >
              <ExternalLink size={13} />
            </a>
          )}

          <button
            type="button"
            className="btn btn-ghost"
            style={{
              color: "hsl(var(--error))",
              padding: "0.4rem",
              background: "hsl(var(--error)/0.05)",
              border: "1px solid hsl(var(--error)/0.1)",
              borderRadius: "0.5rem",
              display: "flex",
              alignItems: "center",
            }}
            onClick={onDelete}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
