import type { Guest, Table } from "@/lib/invitations";
import { GUEST_PAGE_SIZE } from "@/hooks/guests/useGuestFilters";
import GuestTableRow from "./GuestTableRow";
import GuestMobileCard from "./GuestMobileCard";

/** What each row of the list can do to its guest. */
export interface GuestRowHandlers {
  onStatusChange: (g: Guest, status: Guest["status"]) => void;
  onDelete: (g: Guest) => void;
  onEdit: (g: Guest) => void;
  onTableChange: (g: Guest, tableId: string) => void;
  onCopyLink: (g: Guest) => void;
  onSend: (g: Guest) => void;
}

interface GuestListProps {
  /** The guests shown so far (the first pages of the filtered list). */
  visibleGuests: Guest[];
  /** How many match the search and filters, shown or not. */
  filteredCount: number;
  hiddenCount: number;
  onShowMore: () => void;
  eventSlug: string;
  tables: Table[];
  groupNameOf: (g: Guest) => string | undefined;
  selectedIds: string[];
  isAllVisibleSelected: boolean;
  onToggleSelectAll: () => void;
  onToggleSelect: (id: string) => void;
  /** Whose link was just copied, for the row's tick. */
  copiedId: string | null;
  handlers: GuestRowHandlers;
}

/** The guest list: a table on wider screens, cards on a phone, and "show more". */
export default function GuestList({
  visibleGuests,
  filteredCount,
  hiddenCount,
  onShowMore,
  eventSlug,
  tables,
  groupNameOf,
  selectedIds,
  isAllVisibleSelected,
  onToggleSelectAll,
  onToggleSelect,
  copiedId,
  handlers,
}: GuestListProps) {
  return (
    <>
      <div className="glass glass-table-container desktop-table-only" style={{ overflowX: "auto", borderRadius: "1.5rem" }}>
        <table className="data-table" style={{ width: "100%", minWidth: "720px", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "hsl(var(--card2))", borderBottom: "1px solid hsl(var(--border))" }}>
              <th style={{ padding: "1.25rem 1.5rem", width: "50px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
                  <input
                    className="custom-checkbox"
                    type="checkbox"
                    checked={isAllVisibleSelected}
                    aria-label="Selecionar os convidados visíveis"
                    onChange={onToggleSelectAll}
                    style={{ cursor: "pointer", touchAction: "manipulation" }}
                  />
                </div>
              </th>
              <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Convidado</th>
              {tables.length > 0 && <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Mesa</th>}
              <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))" }}>Status</th>
              <th style={{ padding: "1.25rem 1.5rem", fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "hsl(var(--fg2))", textAlign: "right" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {visibleGuests.map(g => (
              <GuestTableRow
                key={g.id}
                eventSlug={eventSlug}
                g={g}
                tables={tables}
                groupName={groupNameOf(g)}
                isSelected={selectedIds.includes(g.id)}
                isCopied={copiedId === g.id}
                isShared={g.lastMessageStatus === "SENT"}
                onSelectToggle={() => onToggleSelect(g.id)}
                onStatusChange={(status) => handlers.onStatusChange(g, status)}
                onDelete={() => handlers.onDelete(g)}
                onEdit={() => handlers.onEdit(g)}
                onTableChange={(tableId) => handlers.onTableChange(g, tableId)}
                onCopyLink={() => handlers.onCopyLink(g)}
                onWhatsAppShare={() => handlers.onSend(g)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Guest List */}
      <div className="mobile-list-only">
        {visibleGuests.map(g => (
          <GuestMobileCard
            key={g.id}
            eventSlug={eventSlug}
            g={g}
            tables={tables}
            groupName={groupNameOf(g)}
            isSelected={selectedIds.includes(g.id)}
            isCopied={copiedId === g.id}
            onSelectToggle={() => onToggleSelect(g.id)}
            onStatusChange={(status) => handlers.onStatusChange(g, status)}
            onDelete={() => handlers.onDelete(g)}
            onEdit={() => handlers.onEdit(g)}
            onTableChange={(tableId) => handlers.onTableChange(g, tableId)}
            onCopyLink={() => handlers.onCopyLink(g)}
            onWhatsAppShare={() => handlers.onSend(g)}
          />
        ))}
      </div>

      {hiddenCount > 0 && (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.4rem", margin: "1.25rem 0 0.5rem" }}>
          <button type="button" className="btn btn-ghost" style={{ fontSize: "0.88rem" }} onClick={onShowMore}>
            Mostrar mais {Math.min(hiddenCount, GUEST_PAGE_SIZE)}
          </button>
          <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))" }}>
            A mostrar {visibleGuests.length} de {filteredCount}. Use a pesquisa ou os filtros para encontrar alguém mais depressa.
          </span>
        </div>
      )}
    </>
  );
}
