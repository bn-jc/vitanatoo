import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SeatingRevealButton from "./SeatingRevealButton";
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

describe("<SeatingRevealButton />", () => {
  it("renders nothing when there is no guest, even if revealed", () => {
    const { container } = render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing for a guest who said they can't come", () => {
    const { container } = render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest()} declined />);
    expect(container).toBeEmptyDOMElement();
    expect(getTablesMock).not.toHaveBeenCalled();
  });

  it("takes the focus and holds the page still while open, and gives both back", async () => {
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest()} />);
    const opener = screen.getByRole("button", { name: "A Minha Mesa" });
    await user.click(opener);
    expect(screen.getByRole("dialog")).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    await waitFor(() => expect(opener).toHaveFocus());
    expect(document.body.style.overflow).toBe("");
  });

  it("shows a floating button instead of an inline section", () => {
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest()} />);
    expect(screen.getByRole("button", { name: /A Minha Mesa|Mesa em Breve/ })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens a modal with a 'coming soon' message before the reveal date", async () => {
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} revealDate={new Date(Date.now() + 86400000).toISOString()} guest={makeGuest()} />);
    await user.click(screen.getByRole("button", { name: "Mesa em Breve" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Mapa de Mesas")).toBeInTheDocument();
    const message = screen.getByText(/Olá Ana, os noivos ainda estão a preparar/);
    // Ends on the reveal date, with no "guarde a surpresa" sign-off.
    expect(message.textContent?.trim()).toMatch(/revelada no dia .+\.$/);
    expect(message).not.toHaveTextContent(/surpresa/i);
  });

  it("shows the couple's extra note under the 'coming soon' message", async () => {
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} revealDate={new Date(Date.now() + 86400000).toISOString()} revealNote="Caso queira presentear, a lista de presentes será partilhada a partir do dia 5 de novembro." guest={makeGuest()} />);
    await user.click(screen.getByRole("button", { name: "Mesa em Breve" }));
    expect(screen.getByText(/a lista de presentes será partilhada/)).toBeInTheDocument();
  });

  it("says when the gift list will be shared, before its reveal date", async () => {
    const user = userEvent.setup();
    const future = new Date(Date.now() + 86400000).toISOString();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} revealDate={future} registry={{ revealDate: "2099-11-05T00:00:00.000Z" }} guest={makeGuest()} />);
    await user.click(screen.getByRole("button", { name: "Mesa em Breve" }));
    expect(screen.getByText(/partilharão a lista de presentes a partir do dia/)).toHaveTextContent(/2099/);
    expect(screen.queryByRole("button", { name: "Ver Lista de Presentes" })).not.toBeInTheDocument();
  });

  it("points to the gift list once it's out, and scrolls there", async () => {
    const user = userEvent.setup();
    const target = document.createElement("div");
    target.id = "registry";
    target.scrollIntoView = vi.fn();
    document.body.appendChild(target);
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} revealDate={new Date(Date.now() + 86400000).toISOString()} registry={{ revealDate: "2020-01-01T00:00:00.000Z" }} guest={makeGuest()} />);
    await user.click(screen.getByRole("button", { name: "Mesa em Breve" }));
    expect(screen.getByText(/a lista de presentes já está disponível/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ver Lista de Presentes" }));
    // Once the dialog has let go of the page, which would undo it.
    await waitFor(() => expect(target.scrollIntoView).toHaveBeenCalled());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    target.remove();
  });

  it("says nothing about gifts when the invitation has no gift list", async () => {
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} revealDate={new Date(Date.now() + 86400000).toISOString()} guest={makeGuest()} />);
    await user.click(screen.getByRole("button", { name: "Mesa em Breve" }));
    expect(screen.queryByText(/presentes/)).not.toBeInTheDocument();
  });

  it("opens a modal with a 'still organizing' message when the guest has no assigned table", async () => {
    getTablesMock.mockResolvedValue([makeTable()]);
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest({ name: "Bruno", tableId: undefined })} />);
    // Let the initial getTables() effect settle before clicking — clicking
    // while it's still pending races the click's state update in jsdom.
    await waitFor(() => expect(getTablesMock).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "A Minha Mesa" }));
    await waitFor(() => expect(screen.getByText("Organizando Lugares")).toBeInTheDocument());
    expect(screen.getByText(/Olá Bruno/)).toBeInTheDocument();
  });

  it("opens a modal with the assigned table name once the guest has a table", async () => {
    getTablesMock.mockResolvedValue([makeTable({ id: "t1", name: "Mesa dos Noivos" })]);
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest({ name: "Ana", tableId: "t1" })} />);
    await waitFor(() => expect(getTablesMock).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "A Minha Mesa" }));
    await waitFor(() => expect(screen.getByText("Mesa dos Noivos")).toBeInTheDocument());
    expect(screen.getByText("Lugar Reservado!")).toBeInTheDocument();
  });

  it("closes the modal on Escape", async () => {
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} guest={makeGuest({ tableId: undefined })} />);
    await waitFor(() => expect(getTablesMock).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "A Minha Mesa" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("uses a default title when none is provided", async () => {
    const user = userEvent.setup();
    render(<SeatingRevealButton invitationId="inv1" colors={colors} fonts={fonts} revealDate={new Date(Date.now() + 86400000).toISOString()} guest={makeGuest()} />);
    await user.click(screen.getByRole("button", { name: "Mesa em Breve" }));
    expect(screen.getByText("Mapa de Mesas")).toBeInTheDocument();
  });
});
