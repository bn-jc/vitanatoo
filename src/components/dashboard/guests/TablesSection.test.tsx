import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, Guest, Table } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/GuestContext", () => ({ useGuestContext: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), toast: vi.fn() }) }));
vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, saveTable: vi.fn(), deleteTable: vi.fn(), saveGuest: vi.fn() };
});

import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { saveTable, deleteTable, saveGuest } from "@/lib/invitations";
import TablesSection, { resolveTableIdFromDropId, seatedCount, dragMoveDescription, waitingForTable } from "./TablesSection";

const useGuestContextMock = vi.mocked(useGuestContext);
const saveTableMock = vi.mocked(saveTable);
const deleteTableMock = vi.mocked(deleteTable);
const saveGuestMock = vi.mocked(saveGuest);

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
    groups: [],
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

describe("resolveTableIdFromDropId", () => {
  it("returns null for the unassigned pool drop id", () => {
    expect(resolveTableIdFromDropId("unassigned")).toBeNull();
  });
  it("extracts the table id for a table drop id", () => {
    expect(resolveTableIdFromDropId("t:abc123")).toBe("abc123");
  });
});

describe("waitingForTable", () => {
  it("lists who confirmed first and leaves out who declined or already sits somewhere", () => {
    const guests = [
      makeGuest({ id: "p", status: "PENDING" }), makeGuest({ id: "d", status: "DECLINED" }),
      makeGuest({ id: "s", status: "CONFIRMED", tableId: "t1" }), makeGuest({ id: "c", status: "CONFIRMED" }),
    ];
    expect(waitingForTable(guests).map((g) => g.id)).toEqual(["c", "p"]);
  });
});

describe("the guests without a table", () => {
  it("finds a name without its accents, and says when a search finds nobody instead of cheering", async () => {
    mockContext({ guests: [makeGuest({ name: "Inês" }), makeGuest({ id: "g2", name: "Rui" }), makeGuest({ id: "g3", name: "Zé", status: "DECLINED" })] });
    const user = userEvent.setup();
    render(<TablesSection />);
    expect(screen.getByText("1 que recusou não aparece aqui.")).toBeInTheDocument();
    const search = screen.getByRole("textbox", { name: "Procurar convidados sem mesa" });
    await user.type(search, "ines");
    expect(screen.getByText("Inês")).toBeInTheDocument();
    expect(screen.queryByText("Rui")).not.toBeInTheDocument();
    await user.type(search, "xyz");
    expect(screen.getByText('Ninguém sem mesa com "inesxyz".')).toBeInTheDocument();
    expect(screen.queryByText(/Todos os convidados têm mesa/)).not.toBeInTheDocument();
  });

  it("starts short on a phone, with the rest a tap away", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    mockContext({ guests: Array.from({ length: 8 }, (_, i) => makeGuest({ id: `g${i}`, name: `Convidado ${i}` })) });
    const user = userEvent.setup();
    render(<TablesSection />);
    expect(screen.getAllByText(/^Convidado \d$/)).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: "Mostrar todos (8)" }));
    expect(screen.getAllByText(/^Convidado \d$/)).toHaveLength(8);
    vi.unstubAllGlobals();
  });
});

describe("dragMoveDescription", () => {
  it("names the guest and both places, with \"Sem mesa\" for no table", () => {
    const guest = makeGuest({ name: "Ana" });
    expect(dragMoveDescription(guest, null, makeTable({ name: "Mesa 2" }))).toBe('Mover Ana de "Sem mesa" para "Mesa 2"?');
    expect(dragMoveDescription(guest, makeTable({ name: "Mesa 1" }), null)).toBe('Mover Ana de "Mesa 1" para "Sem mesa"?');
  });
});

describe("seatedCount", () => {
  it("sums party sizes of guests assigned to the given table", () => {
    const guests = [makeGuest({ tableId: "t1", count: 2 }), makeGuest({ id: "g2", tableId: "t1", count: 3 }), makeGuest({ id: "g3", tableId: "t2", count: 5 })];
    expect(seatedCount("t1", guests)).toBe(5);
  });

  it("leaves out who declined, and counts only who's coming", () => {
    const guests = [
      makeGuest({ tableId: "t1", count: 4, attendingCount: 3, status: "CONFIRMED" }),
      makeGuest({ id: "g2", tableId: "t1", count: 2, status: "DECLINED" }),
      makeGuest({ id: "g3", tableId: "t1", count: 1, status: "PENDING" }),
    ];
    expect(seatedCount("t1", guests)).toBe(4);
  });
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
    expect(screen.getByRole("heading", { name: "Mesa 1" })).toBeInTheDocument();
    expect(screen.getByText("3 / 4 lugares")).toBeInTheDocument();
    expect(screen.getByText("3 / 4")).toBeInTheDocument();
  });

  it("collapses and expands a table, hiding its occupancy bar and guest list", async () => {
    mockContext({
      tables: [makeTable({ capacity: 4 })],
      guests: [makeGuest({ tableId: "t1", count: 2 })],
    });
    const user = userEvent.setup();
    render(<TablesSection />);

    expect(screen.getByText("Ocupação")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();

    await user.click(screen.getByTitle("Colapsar mesa"));
    expect(screen.queryByText("Ocupação")).not.toBeInTheDocument();
    expect(screen.queryByText("Ana")).not.toBeInTheDocument();
    expect(screen.getByText("2 / 4 lugares")).toBeInTheDocument();

    await user.click(screen.getByTitle("Expandir mesa"));
    expect(screen.getByText("Ocupação")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
  });

  it("warns when a table is over capacity", () => {
    mockContext({
      tables: [makeTable({ capacity: 2 })],
      guests: [makeGuest({ tableId: "t1", count: 3 })],
    });
    render(<TablesSection />);
    expect(screen.getByText(/Excedida em 1 lugar/)).toBeInTheDocument();
  });

  it("lists guests without a table in the unassigned pool, filtered by search", async () => {
    mockContext({
      guests: [makeGuest({ name: "Ana Silva" }), makeGuest({ id: "g2", name: "Bruno Costa" })],
    });
    const user = userEvent.setup();
    render(<TablesSection />);
    expect(screen.getByText("Ana Silva")).toBeInTheDocument();
    expect(screen.getByText("Bruno Costa")).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("Procurar..."), "ana");
    expect(screen.getByText("Ana Silva")).toBeInTheDocument();
    expect(screen.queryByText("Bruno Costa")).not.toBeInTheDocument();
  });

  it("opens the inline create-table form and creates a table on submit", async () => {
    const setTables = vi.fn();
    mockContext({ setTables });
    saveTableMock.mockResolvedValue(makeTable({ id: "new1", name: "Mesa Nova" }));
    const user = userEvent.setup();
    render(<TablesSection />);

    await user.click(screen.getByText("Nova mesa"));
    await user.type(screen.getByPlaceholderText(/Mesa dos Noivos/), "Mesa Nova");
    await user.click(screen.getByRole("button", { name: "Criar" }));

    expect(saveTableMock).toHaveBeenCalledWith(expect.objectContaining({ name: "Mesa Nova", invitationId: "inv1" }));
    expect(setTables).toHaveBeenCalledWith(expect.any(Function));
  });

  it("edits a table's name and capacity inline", async () => {
    const setTables = vi.fn();
    mockContext({ tables: [makeTable()], setTables });
    saveTableMock.mockResolvedValue(makeTable({ name: "Mesa VIP", capacity: 6 }));
    const user = userEvent.setup();
    render(<TablesSection />);

    await user.click(screen.getByTitle("Editar mesa"));
    const nameInput = screen.getByDisplayValue("Mesa 1");
    await user.clear(nameInput);
    await user.type(nameInput, "Mesa VIP");
    await user.click(screen.getByTitle("Guardar"));

    expect(saveTableMock).toHaveBeenCalledWith(expect.objectContaining({ name: "Mesa VIP" }));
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

    await user.click(screen.getByTitle("Remover mesa"));

    const modalArg = setConfirmModal.mock.calls[0][0];
    await modalArg.onConfirm();

    expect(deleteTableMock).toHaveBeenCalledWith("t1");
    expect(setTables).toHaveBeenCalledWith(expect.any(Function));
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
  });

  it("seats a guest from the picker on their chip, without dragging", async () => {
    const setGuests = vi.fn();
    saveGuestMock.mockImplementation(async (g) => g);
    mockContext({ setGuests, tables: [makeTable()], guests: [makeGuest({ name: "Ana", tableId: null })] });
    const user = userEvent.setup();
    render(<TablesSection />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Mesa de Ana" }), "t1");
    expect(saveGuestMock).toHaveBeenCalledWith(expect.objectContaining({ tableId: "t1" }));
  });
});
