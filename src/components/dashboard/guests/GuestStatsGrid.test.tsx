import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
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
    render(<GuestStatsGrid guests={guests} statusFilter="ALL" setStatusFilter={vi.fn()} setFilterLoading={vi.fn()} />);

    expect(screen.getByText("Total Convidados").nextSibling?.textContent).toBe("10");
    expect(screen.getByText("Confirmados").nextSibling?.textContent).toBe("5");
    expect(screen.getByText("Pendentes").nextSibling?.textContent).toBe("1");
    expect(screen.getByText("Recusados").nextSibling?.textContent).toBe("4");
  });

  it("renders zero counts for an empty guest list", () => {
    render(<GuestStatsGrid guests={[]} statusFilter="ALL" setStatusFilter={vi.fn()} setFilterLoading={vi.fn()} />);
    expect(screen.getAllByText("0")).toHaveLength(4);
  });

  describe("clicking a stat card", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it("sets the filter, briefly flags loading, then clears it", () => {
      const setStatusFilter = vi.fn();
      const setFilterLoading = vi.fn();
      render(<GuestStatsGrid guests={[]} statusFilter="ALL" setStatusFilter={setStatusFilter} setFilterLoading={setFilterLoading} />);

      fireEvent.click(screen.getByText("Confirmados"));

      expect(setFilterLoading).toHaveBeenCalledWith(true);
      expect(setStatusFilter).toHaveBeenCalledWith("CONFIRMED");
      expect(setFilterLoading).not.toHaveBeenCalledWith(false);

      vi.advanceTimersByTime(300);
      expect(setFilterLoading).toHaveBeenCalledWith(false);
    });
  });
});
