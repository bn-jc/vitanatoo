"use client";
import React from "react";
import { Eye, Trash2 } from "lucide-react";
import { type Guest, type Table } from "@/lib/invitations";
import { unreachedPhones } from "@/lib/guest-phones";
import GuestPhoneNumbers from "@/components/dashboard/guests/GuestPhoneNumbers";
import { getInitials, avatarColour } from "@/lib/guestAvatar";
import { formatRelativeTime } from "@/lib/date-utils";
import { viewsLabel } from "@/lib/guests/views-label";
import GuestStatusBadge, { type GuestStatus } from "./GuestStatusBadge";
import GuestActionButtons from "./GuestActionButtons";
import GuestGroupChip from "./GuestGroupChip";
import { companionsLine } from "@/lib/companion-names";
import { peopleComing, isComingWithFewer } from "@/lib/guests/attending";

export const WhatsAppIcon = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" />
    <path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
  </svg>
);

interface GuestTableRowProps {
  eventSlug: string;
  g: Guest;
  tables: Table[];
  /** Name of the guest's group, if any. */
  groupName?: string;
  isSelected: boolean;
  isCopied: boolean;
  isShared: boolean;
  onSelectToggle: () => void;
  onStatusChange: (status: GuestStatus) => void;
  onDelete: () => void;
  onEdit: () => void;
  onTableChange: (tableId: string) => void;
  onCopyLink: () => void;
  onWhatsAppShare: () => void;
}

export default function GuestTableRow({
  eventSlug,
  g,
  tables,
  groupName,
  isSelected,
  isCopied,
  isShared,
  onSelectToggle,
  onStatusChange,
  onDelete,
  onEdit,
  onTableChange,
  onCopyLink,
  onWhatsAppShare,
}: GuestTableRowProps) {
  // The first few, so a long party doesn't take over the row.
  const partlySent = unreachedPhones(g).length > 0;
  const companions = companionsLine(g.companionNames, 3);
  return (
    <tr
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
        borderBottom: "1px solid hsl(var(--border))",
        background: isSelected ? "hsl(var(--p)/0.05)" : "transparent",
        cursor: "pointer",
      }}
    >
      <td style={{ padding: "1.1rem 1rem" }} data-label="Selecionar">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
          }}
        >
          <input
            className="custom-checkbox"
            type="checkbox"
            aria-label={`Selecionar ${g.name}`}
            checked={isSelected}
            onChange={onSelectToggle}
            style={{ cursor: "pointer", touchAction: "manipulation" }}
          />
        </div>
      </td>
      <td style={{ padding: "1.1rem 1rem" }} data-label="Convidado">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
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
          <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem 0.5rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="guest-name-btn"
                onClick={onEdit}
                aria-haspopup="dialog"
                aria-label={`Editar ${g.name}`}
                style={{ fontWeight: 600, padding: "2px 0", textAlign: "left", color: "inherit", cursor: "pointer", overflowWrap: "anywhere" }}
              >
                {g.name}
              </button>
              {g.count > 1 && (
                <span
                  style={{
                    background: "hsl(var(--p)/0.1)",
                    color: "hsl(var(--p))",
                    fontSize: "0.75rem",
                    padding: "0.15rem 0.5rem",
                    borderRadius: "999px",
                    fontWeight: 700,
                  }}
                  title={isComingWithFewer(g) ? `Vêm ${peopleComing(g)} das ${g.count} pessoas convidadas` : `Grupo de ${g.count} pessoas`}
                >
                  👥 {isComingWithFewer(g) ? `${peopleComing(g)} de ${g.count}` : `×${g.count}`}
                </span>
              )}
              {groupName && <GuestGroupChip name={groupName} />}
            </div>
            {companions && (
              <span data-testid="guest-row-companions" style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", overflowWrap: "anywhere" }}>
                {companions}
              </span>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.25rem 0.6rem", fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>
              <GuestPhoneNumbers guest={g} none="Sem contacto" />
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem" }} title={`${viewsLabel(g.openedCount)}${g.lastOpenedAt ? `, a última ${formatRelativeTime(g.lastOpenedAt)}` : ""}`}>
                <Eye size={11} /> {g.openedCount ?? 0}
                {g.lastOpenedAt && <span data-testid="guest-row-last-opened"> · {formatRelativeTime(g.lastOpenedAt)}</span>}
              </span>
              {isShared && (
                <span
                  style={{
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    color: partlySent ? "hsl(var(--warn))" : "hsl(var(--ok))",
                    background: partlySent ? "hsl(var(--warn) / 0.1)" : "hsl(145 60% 50%/0.1)",
                    border: partlySent ? "1px solid hsl(var(--warn) / 0.25)" : "1px solid hsl(145 60% 50%/0.2)",
                    borderRadius: "999px",
                    padding: "0.05rem 0.5rem",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.2rem",
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                  }}
                >
                  {partlySent ? "1 de 2" : "✓ Enviado"}
                </span>
              )}
            </div>
          </div>
        </div>
      </td>
      {tables.length > 0 && (
        <td style={{ padding: "1.1rem 1rem" }} data-label="Mesa">
          <select
            className="input"
            style={{
              padding: "0.35rem 0.75rem",
              height: "auto",
              width: "auto",
              fontSize: "0.85rem",
              borderRadius: "0.75rem",
              background: "hsl(var(--bg2))",
              border: "1px solid hsl(var(--border))",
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
        </td>
      )}
      <td style={{ padding: "1.1rem 1rem" }} data-label="Resposta">
        <GuestStatusBadge status={g.status} onChange={onStatusChange} />
      </td>
      <td style={{ padding: "1.1rem 1rem", textAlign: "right" }} data-label="Ações">
        <div
          style={{
            display: "flex",
            gap: "0.4rem",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          <GuestActionButtons
            eventSlug={eventSlug}
            guestSlug={g.slug ?? ""}
            isCopied={isCopied}
            onCopyLink={onCopyLink}
            onWhatsAppShare={onWhatsAppShare}
          />
          <button
            type="button"
            className="btn btn-ghost"
            style={{
              color: "hsl(var(--error))",
              padding: "0.5rem",
              background: "hsl(var(--error)/0.05)",
              border: "1px solid hsl(var(--error)/0.1)",
              borderRadius: "0.75rem",
            }}
            onClick={onDelete}
            title="Remover convidado"
            aria-label="Remover convidado"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
