import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, batchUpdateGuests: vi.fn(), saveTable: vi.fn() };
});

import { batchUpdateGuests, saveTable, type Guest, type GuestGroup, type Table } from "@/lib/invitations";
import GroupSeatingCard from "./GroupSeatingCard";

const guest = (id: string, groupId: string | null, tableId: string | null = null, count = 1) =>
  ({ id, name: id, status: "PENDING", count, invitationId: "inv1", groupId, tableId }) as Guest;
const groups: GuestGroup[] = [{ id: "fam", name: "Família", invitationId: "inv1" }, { id: "ami", name: "Amigos", invitationId: "inv1" }];
const tables: Table[] = [{ id: "t1", name: "Mesa 1", capacity: 10, invitationId: "inv1" }];

function setup(guests: Guest[]) {
  const props = { invitationId: "inv1", guests, groups, tables, setGuests: vi.fn(), setTables: vi.fn(), onSuccess: vi.fn(), onError: vi.fn() };
  render(<GroupSeatingCard {...props} />);
  return props;
}

beforeEach(() => {
  vi.mocked(batchUpdateGuests).mockReset().mockResolvedValue(1);
  vi.mocked(saveTable).mockReset();
});

describe("<GroupSeatingCard />", () => {
  it("seats a group's guests without a table at the chosen table, leaving seated ones alone", async () => {
    const user = userEvent.setup();
    const props = setup([guest("a", "fam", null, 2), guest("b", "fam", "t9"), guest("c", "ami")]);
    await user.selectOptions(screen.getByLabelText("Grupo"), "fam");
    expect(screen.getByText(/1 convidado \(2 pessoas\) sem mesa/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Mesa"), "t1");
    await user.click(screen.getByRole("button", { name: "Sentar" }));
    expect(batchUpdateGuests).toHaveBeenCalledWith("inv1", ["a"], { action: "table", tableId: "t1" });
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith("Família: 2 pessoas sentadas na Mesa 1."));
  });

  it("creates one table per group with guests still to seat, named after the group", async () => {
    const user = userEvent.setup();
    vi.mocked(saveTable).mockImplementation(async (t) => ({ ...t, id: `new-${t.name}` }) as Table);
    const props = setup([guest("a", "fam", null, 3), guest("c", "ami", "t1")]);
    await user.click(screen.getByRole("button", { name: /criar uma mesa para cada grupo \(1\)/ }));
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith("1 mesa criada, com o seu grupo sentado."));
    expect(saveTable).toHaveBeenCalledWith(expect.objectContaining({ name: "Família", capacity: 8 }));
    expect(batchUpdateGuests).toHaveBeenCalledWith("inv1", ["a"], { action: "table", tableId: "new-Família" });
  });
});
