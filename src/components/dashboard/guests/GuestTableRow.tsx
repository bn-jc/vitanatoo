"use client";
import React from "react";
import { Eye, Check, Copy, Trash2, ExternalLink } from "lucide-react";
import { type Guest, type Table } from "@/lib/invitations";
import { generateSlugPath } from "@/lib/slug";
import GuestStatusBadge from "./GuestStatusBadge";

export const WhatsAppIcon = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor">
    <path d="M12.031 6c-2.756 0-4.996 2.24-4.996 4.996 0 .88.228 1.708.629 2.428L7 17l3.696-.968a4.954 4.954 0 0 0 2.335.586c2.756 0 4.996-2.24 4.996-4.996C17.027 8.24 14.787 6 12.031 6zm3.328 6.964c-.136.384-.664.712-1.072.8-.28.056-.64.088-1.032-.04a4.673 4.673 0 0 1-2.248-1.488 4.746 4.746 0 0 1-1.032-2.184c-.096-.48.168-.736.376-.944l.264-.264c.08-.08.152-.104.208-.04.056.056.496 1.208.536 1.296.04.08.024.168-.024.264l-.176.216c-.056.072-.112.152-.048.264.296.504.656.92 1.072 1.296.544.488 1.024.712 1.168.784.144.072.224.056.312-.04l.296-.344c.08-.096.168-.08.264-.048.096.032 1.632.768 1.688.824.056.056.096.128.064.264z" />
    <path d="M12 2C6.477 2 2 6.477 2 12c0 2.012.597 3.887 1.625 5.46L2 22l4.73-1.573A9.954 9.954 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18a7.95 7.95 0 0 1-4.223-1.207l-.3-.178-2.816.937.954-2.756-.195-.31A7.952 7.952 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z" />
  </svg>
);

interface GuestTableRowProps {
  g: Guest;
  invitationId: string;
  isPaid: boolean;
  testGuestId: string | undefined;
  tables: Table[];
  isSelected: boolean;
  isCopied: boolean;
  isShared: boolean;
  onSelectToggle: () => void;
  onStatusToggle: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onTableChange: (tableId: string) => void;
  onCopyLink: () => void;
  onWhatsAppShare: () => void;
}

export default function GuestTableRow({
  g,
  invitationId,
  isPaid,
  testGuestId,
  tables,
  isSelected,
  isCopied,
  isShared,
  onSelectToggle,
  onStatusToggle,
  onDelete,
  onEdit,
  onTableChange,
  onCopyLink,
  onWhatsAppShare,
}: GuestTableRowProps) {
  const isTestGuest = g.id === testGuestId;
  const isAllowedToAccess = isPaid || isTestGuest;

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
      <td style={{ padding: "1.25rem 1.5rem" }} data-label="Selecionar">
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
            checked={isSelected}
            onChange={onSelectToggle}
            style={{ cursor: "pointer", touchAction: "manipulation" }}
          />
        </div>
      </td>
      <td
        style={{ padding: "1.25rem 1.5rem", fontWeight: 600 }}
        data-label="Nome"
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span>{g.name}</span>
          {g.count > 1 && (
            <span
              style={{
                background: "hsl(var(--p)/0.1)",
                color: "hsl(var(--p))",
                fontSize: "0.7rem",
                padding: "0.15rem 0.5rem",
                borderRadius: "999px",
                fontWeight: 700,
              }}
              title={`Grupo de ${g.count} pessoas`}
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
              title="Este convite pessoal está ativo para testar as funcionalidades do convite."
            >
              Teste de Fluxo
            </span>
          )}
        </div>
      </td>
      <td
        style={{
          padding: "1.25rem 1.5rem",
          color: "hsl(var(--fg2))",
          fontSize: "0.9rem",
        }}
        data-label="Contacto"
      >
        {g.phone || "—"}
      </td>
      <td style={{ padding: "1.25rem 1.5rem" }} data-label="Pessoas">
        <span
          style={{
            padding: "0.25rem 0.75rem",
            borderRadius: "999px",
            background: "hsl(var(--card2))",
            fontSize: "0.85rem",
            fontWeight: 600,
          }}
        >
          {g.count}
        </span>
      </td>
      <td style={{ padding: "1.25rem 1.5rem" }} data-label="Mesa">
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
      <td style={{ padding: "1.25rem 1.5rem" }} data-label="Status">
        <GuestStatusBadge status={g.status} onClick={onStatusToggle} />
      </td>
      <td style={{ padding: "1.25rem 1.5rem" }} data-label="Visualizações">
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.3rem",
            fontSize: "0.85rem",
            color: g.openedCount ? "hsl(var(--p))" : "hsl(var(--fg2))",
            fontWeight: g.openedCount ? 700 : 500,
          }}
          title={`${g.openedCount ?? 0} visualizações`}
        >
          <Eye size={14} /> {g.openedCount ?? 0}
        </span>
      </td>
      <td style={{ padding: "1.25rem 1.5rem" }} data-label="Convite">
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {isShared && (
            <span
              style={{
                fontSize: "0.65rem",
                fontWeight: 700,
                color: "hsl(145 60% 42%)",
                background: "hsl(145 60% 50%/0.1)",
                border: "1px solid hsl(145 60% 50%/0.2)",
                borderRadius: "999px",
                padding: "0.2rem 0.5rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.2rem",
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              ✓ Enviado
            </span>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!isAllowedToAccess}
            style={{
              padding: "0.5rem",
              fontSize: "0.75rem",
              background: isCopied
                ? "hsl(145 60% 50% / 0.1)"
                : "hsl(var(--bg2))",
              color: isCopied ? "hsl(145 60% 50%)" : "hsl(var(--fg2))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "0.75rem",
              transition: "all 0.2s ease",
              opacity: !isAllowedToAccess ? 0.5 : 1,
              cursor: !isAllowedToAccess ? "not-allowed" : "pointer",
            }}
            onClick={onCopyLink}
            title={!isAllowedToAccess ? "Ativação necessária" : "Copiar Link"}
          >
            {isCopied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!isAllowedToAccess}
            style={{
              padding: "0.5rem",
              fontSize: "0.75rem",
              background: "hsl(145 60% 50% / 0.08)",
              color: "hsl(145 60% 45%)",
              border: "1px solid hsl(145 60% 50% / 0.2)",
              borderRadius: "0.75rem",
              transition: "all 0.2s ease",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: !isAllowedToAccess ? 0.5 : 1,
              cursor: !isAllowedToAccess ? "not-allowed" : "pointer",
            }}
            onClick={onWhatsAppShare}
            title={
              !isAllowedToAccess ? "Ativação necessária" : "Enviar por WhatsApp"
            }
          >
            <WhatsAppIcon size={14} />
          </button>

          {!isAllowedToAccess ? (
            <button
              type="button"
              className="btn btn-ghost"
              disabled
              style={{
                padding: "0.5rem",
                fontSize: "0.75rem",
                background: "hsl(var(--bg2))",
                color: "hsl(var(--fg2))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.75rem",
                transition: "all 0.2s ease",
                opacity: 0.5,
                cursor: "not-allowed",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              title="Ativação necessária"
            >
              <ExternalLink size={14} />
            </button>
          ) : (
            <a
              href={`${generateSlugPath(invitationId, g.id)}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost"
              style={{
                padding: "0.5rem",
                fontSize: "0.75rem",
                textDecoration: "none",
                background: "hsl(var(--bg2))",
                color: "hsl(var(--fg2))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "0.75rem",
                transition: "all 0.2s ease",
              }}
              title="Ver Convite"
            >
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </td>
      <td
        style={{ padding: "1.25rem 1.5rem", textAlign: "right" }}
        data-label="Acções"
      >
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
        >
          <Trash2 size={16} />
        </button>
      </td>
    </tr>
  );
}
