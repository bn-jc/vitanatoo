import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import GuestList from "./GuestList";
import GuestListControls from "./GuestListControls";
import type { Guest, Table } from "@/lib/invitations";

const guest = { id: "g1", name: "Ana", slug: "ana", status: "PENDING", count: 1, invitationId: "inv1", openedCount: 0 } as Guest;
const table = { id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table;

function List({ tables }: { tables: Table[] }) {
  return (
    <>
      <GuestListControls
        quickFilter="ALL" onQuickFilterChange={vi.fn()} sort="name" onSortChange={vi.fn()} tables={tables}
        shown={1} total={1} shownPeople={1} hasActiveFilters={false} onClearFilters={vi.fn()}
      />
      <GuestList
        visibleGuests={[guest]} filteredCount={1} hiddenCount={0} onShowMore={vi.fn()} eventSlug="sabado" tables={tables}
        groupNameOf={() => undefined} selectedIds={[]} isAllVisibleSelected={false} onToggleSelectAll={vi.fn()} onToggleSelect={vi.fn()} copiedId={null}
        handlers={{ onStatusChange: vi.fn(), onDelete: vi.fn(), onEdit: vi.fn(), onTableChange: vi.fn(), onCopyLink: vi.fn(), onSend: vi.fn() }}
      />
    </>
  );
}

it("says nothing of tables until there are some, in the rows, the phone cards or the filter", () => {
  const { rerender } = render(<List tables={[]} />);
  expect(screen.queryByRole("columnheader", { name: "Mesa" })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Mesa do convidado")).not.toBeInTheDocument();
  expect(screen.queryByRole("option", { name: "Sem mesa" })).not.toBeInTheDocument();
  // As many cells as headings, or the columns would shift.
  expect(screen.getAllByRole("cell")).toHaveLength(screen.getAllByRole("columnheader").length);

  rerender(<List tables={[table]} />);
  expect(screen.getByRole("columnheader", { name: "Mesa" })).toBeInTheDocument();
  expect(screen.getAllByLabelText("Mesa do convidado")).toHaveLength(2);
  expect(screen.getByRole("option", { name: "Sem mesa" })).toBeInTheDocument();
});
