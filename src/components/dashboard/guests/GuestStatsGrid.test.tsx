import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import GuestStatsGrid from "./GuestStatsGrid";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("<GuestStatsGrid />", () => {
  it("sums the `count` field per status bucket", () => {
    const guests = [
      makeGuest({ id: "1", status: "CONFIRMED", count: 2 }),
      makeGuest({ id: "2", status: "CONFIRMED", count: 3 }),
      makeGuest({ id: "3", status: "PENDING", count: 1 }),
      makeGuest({ id: "4", status: "DECLINED", count: 4 }),
    ];
    render(<GuestStatsGrid guests={guests} statusFilter="ALL" setStatusFilter={vi.fn()} />);

    expect(screen.getByText("Total Convidados").nextSibling?.textContent).toBe("10");
    expect(screen.getByText("Confirmados").nextSibling?.textContent).toBe("5");
    expect(screen.getByText("Pendentes").nextSibling?.textContent).toBe("1");
    expect(screen.getByText("Recusados").nextSibling?.textContent).toBe("4");
  });

  it("renders zero counts for an empty guest list", () => {
    render(<GuestStatsGrid guests={[]} statusFilter="ALL" setStatusFilter={vi.fn()} />);
    expect(screen.getAllByText("0")).toHaveLength(4);
  });

  describe("clicking a stat card", () => {
    it("filters by that answer straight away", () => {
      const setStatusFilter = vi.fn();
      render(<GuestStatsGrid guests={[]} statusFilter="ALL" setStatusFilter={setStatusFilter} />);
      fireEvent.click(screen.getByRole("button", { name: /Confirmados/ }));
      expect(setStatusFilter).toHaveBeenCalledWith("CONFIRMED");
    });

    it("clicking the active one again shows everyone", () => {
      const setStatusFilter = vi.fn();
      render(<GuestStatsGrid guests={[]} statusFilter="CONFIRMED" setStatusFilter={setStatusFilter} />);
      const tile = screen.getByRole("button", { name: /Confirmados/ });
      expect(tile).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(tile);
      expect(setStatusFilter).toHaveBeenCalledWith("ALL");
    });
  });
});
