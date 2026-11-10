import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestGroupFilter from "./GuestGroupFilter";
import type { Guest, GuestGroup } from "@/lib/invitations";
import { UNGROUPED_FILTER } from "@/lib/guests/groups";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g", name: "Ana", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

const groups: GuestGroup[] = [
  { id: "grp1", name: "Família da Noiva", invitationId: "inv1" },
  { id: "grp2", name: "Amigos", invitationId: "inv1" },
];

const guests = [
  makeGuest({ id: "1", groupId: "grp1", count: 3, status: "CONFIRMED" }),
  makeGuest({ id: "2", groupId: "grp1", count: 2 }),
  makeGuest({ id: "3", groupId: "grp2", count: 1, status: "CONFIRMED" }),
  makeGuest({ id: "4", count: 4 }),
];

describe("<GuestGroupFilter />", () => {
  it("shows confirmed/total people for everyone, each group and the ungrouped", () => {
    render(<GuestGroupFilter guests={guests} groups={groups} groupFilter="ALL" setGroupFilter={vi.fn()} onManageGroups={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Todos/ })).toHaveTextContent("4/10");
    expect(screen.getByRole("button", { name: /Família da Noiva/ })).toHaveTextContent("3/5");
    expect(screen.getByRole("button", { name: /Amigos/ })).toHaveTextContent("1/1");
    expect(screen.getByRole("button", { name: /Sem grupo/ })).toHaveTextContent("0/4");
  });

  it("marks the active pill and switches the filter on click", async () => {
    const setGroupFilter = vi.fn();
    const user = userEvent.setup();
    render(<GuestGroupFilter guests={guests} groups={groups} groupFilter="grp2" setGroupFilter={setGroupFilter} onManageGroups={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Amigos/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Todos/ })).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: /Família da Noiva/ }));
    expect(setGroupFilter).toHaveBeenCalledWith("grp1");
    await user.click(screen.getByRole("button", { name: /Sem grupo/ }));
    expect(setGroupFilter).toHaveBeenCalledWith(UNGROUPED_FILTER);
  });

  it("hides 'Sem grupo' once everyone has a group", () => {
    render(<GuestGroupFilter guests={guests.slice(0, 3)} groups={groups} groupFilter="ALL" setGroupFilter={vi.fn()} onManageGroups={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Sem grupo/ })).not.toBeInTheDocument();
  });

  it("shows only a 'Criar grupos' button before any group exists", async () => {
    const onManageGroups = vi.fn();
    const user = userEvent.setup();
    render(<GuestGroupFilter guests={guests} groups={[]} groupFilter="ALL" setGroupFilter={vi.fn()} onManageGroups={onManageGroups} />);
    expect(screen.queryByRole("button", { name: /Todos/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Criar grupos" }));
    expect(onManageGroups).toHaveBeenCalled();
  });

  it("in the Messages tab: counts guests in the list, and offers no group manager", () => {
    render(<GuestGroupFilter guests={guests} groups={groups} groupFilter="ALL" setGroupFilter={vi.fn()} countMode="guests" />);
    expect(screen.getByRole("button", { name: /Família da Noiva/ })).toHaveTextContent("Família da Noiva2");
    expect(screen.getByRole("button", { name: /Todos/ })).toHaveTextContent("Todos4");
    expect(screen.queryByRole("button", { name: /Gerir grupos/ })).not.toBeInTheDocument();
  });
});
