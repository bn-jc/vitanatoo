import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, Guest, Table } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/layout", () => ({ useGuestContext: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), toast: vi.fn() }) }));
vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, saveTable: vi.fn(), deleteTable: vi.fn() };
});

import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/layout";
import { saveTable, deleteTable } from "@/lib/invitations";
import TablesSection from "./TablesSection";

const useGuestContextMock = vi.mocked(useGuestContext);
const saveTableMock = vi.mocked(saveTable);
const deleteTableMock = vi.mocked(deleteTable);

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

function makeTable(overrides: Partial<Table> = {}): Table {
  return { id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 4, ...overrides } as Table;
}

function mockContext(overrides: Record<string, unknown> = {}) {
  const ctx = {
    inv: { id: "inv1" } as Invitation,
    guests: [] as Guest[],
    setGuests: vi.fn(),
    tables: [] as Table[],
    setTables: vi.fn(),
    setConfirmModal: vi.fn(),
    ...overrides,
  };
  useGuestContextMock.mockReturnValue(ctx as never);
  return ctx;
}

beforeEach(() => {
  saveTableMock.mockReset();
  deleteTableMock.mockReset();
});

describe("<TablesSection />", () => {
  it("renders nothing without an invitation", () => {
    mockContext({ inv: null });
    const { container } = render(<TablesSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows each table's name, capacity, and occupancy", () => {
    mockContext({
      tables: [makeTable({ capacity: 4 })],
      guests: [makeGuest({ tableId: "t1", count: 2 }), makeGuest({ id: "g2", tableId: "t1", count: 1 })],
    });
    render(<TablesSection />);
    expect(screen.getByText("Mesa 1")).toBeInTheDocument();
    expect(screen.getByText("Capacidade: 4 lugares")).toBeInTheDocument();
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
  });

  it("warns when a table is over capacity", () => {
    mockContext({
      tables: [makeTable({ capacity: 2 })],
      guests: [makeGuest({ tableId: "t1", count: 3 })],
    });
    render(<TablesSection />);
    expect(screen.getByText(/Capacidade excedida em 1 lugar/)).toBeInTheDocument();
  });

  it("expands to show seated guests when the card is clicked", async () => {
    mockContext({
      tables: [makeTable()],
      guests: [makeGuest({ name: "Bruno", tableId: "t1", count: 1 })],
    });
    const user = userEvent.setup();
    render(<TablesSection />);
    expect(screen.queryByText("Bruno")).not.toBeInTheDocument();
    await user.click(screen.getByText("Mesa 1"));
    expect(screen.getByText("Bruno")).toBeInTheDocument();
  });

  it("shows an empty message for an expanded table with no guests", async () => {
    mockContext({ tables: [makeTable()], guests: [] });
    const user = userEvent.setup();
    render(<TablesSection />);
    await user.click(screen.getByText("Mesa 1"));
    expect(screen.getByText("Nenhum convidado nesta mesa.")).toBeInTheDocument();
  });

  it("opens the create-table modal and creates a table on submit", async () => {
    const setTables = vi.fn();
    mockContext({ setTables });
    saveTableMock.mockResolvedValue(makeTable({ id: "new1", name: "Mesa Nova" }));
    const user = userEvent.setup();
    render(<TablesSection />);

    await user.click(screen.getByText("Criar Nova Mesa"));
    await user.type(screen.getByPlaceholderText(/Mesa dos Noivos/), "Mesa Nova");
    await user.click(screen.getByRole("button", { name: /Criar Mesa/ }));

    expect(saveTableMock).toHaveBeenCalledWith(expect.objectContaining({ name: "Mesa Nova", invitationId: "inv1" }));
    expect(setTables).toHaveBeenCalledWith(expect.any(Function));
  });

  it("deletes a table (and unassigns its guests) after confirming", async () => {
    const setConfirmModal = vi.fn();
    const setTables = vi.fn();
    const setGuests = vi.fn();
    mockContext({ tables: [makeTable()], setConfirmModal, setTables, setGuests });
    deleteTableMock.mockResolvedValue(true);
    const user = userEvent.setup();
    render(<TablesSection />);

    // Delete button is the only icon-only (unnamed) button in this render.
    await user.click(screen.getByRole("button", { name: "" }));

    const modalArg = setConfirmModal.mock.calls[0][0];
    await modalArg.onConfirm();

    expect(deleteTableMock).toHaveBeenCalledWith("t1");
    expect(setTables).toHaveBeenCalledWith(expect.any(Function));
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
  });
});
