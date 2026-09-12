import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import SeatingChart from "./SeatingChart";
import type { Guest, Table } from "@/lib/invitations";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, getTables: vi.fn() };
});

import { getTables } from "@/lib/invitations";

const getTablesMock = vi.mocked(getTables);

const colors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts = { heading: "Serif", body: "Sans" };

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

function makeTable(overrides: Partial<Table> = {}): Table {
  return { id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 4, ...overrides } as Table;
}

beforeEach(() => {
  getTablesMock.mockReset().mockResolvedValue([]);
});

describe("<SeatingChart />", () => {
  it("shows a 'coming soon' message before the reveal date", () => {
    render(<SeatingChart invitationId="inv1" colors={colors} fonts={fonts} revealDate={new Date(Date.now() + 86400000).toISOString()} guest={makeGuest()} />);
    expect(screen.getByText("Em breve!")).toBeInTheDocument();
  });

  it("renders nothing when there is no guest, even if revealed", () => {
    const { container } = render(<SeatingChart invitationId="inv1" colors={colors} fonts={fonts} guest={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a 'still organizing' message when the guest has no assigned table", async () => {
    getTablesMock.mockResolvedValue([makeTable()]);
    render(<SeatingChart invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest({ name: "Bruno", tableId: undefined })} />);
    await waitFor(() => expect(screen.getByText("Organizando Lugares")).toBeInTheDocument());
    expect(screen.getByText(/Olá Bruno/)).toBeInTheDocument();
  });

  it("shows the assigned table name once the guest has a table", async () => {
    getTablesMock.mockResolvedValue([makeTable({ id: "t1", name: "Mesa dos Noivos" })]);
    render(<SeatingChart invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest({ name: "Ana", tableId: "t1" })} />);
    await waitFor(() => expect(screen.getByText("Mesa dos Noivos")).toBeInTheDocument());
    expect(screen.getByText("Lugar Reservado!")).toBeInTheDocument();
  });

  it("uses a default title when none is provided", async () => {
    getTablesMock.mockResolvedValue([makeTable({ tableId: "t1" } as never)]);
    render(<SeatingChart invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest({ tableId: undefined })} />);
    await waitFor(() => expect(screen.getByText("Mapa de Mesas")).toBeInTheDocument());
  });
});
