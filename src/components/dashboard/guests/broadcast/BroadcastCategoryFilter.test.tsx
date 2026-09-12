import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BroadcastCategoryFilter from "./BroadcastCategoryFilter";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("<BroadcastCategoryFilter />", () => {
  const guests = [
    makeGuest({ id: "1", status: "PENDING" }), // not sent
    makeGuest({ id: "2", status: "PENDING" }), // will be marked shared -> NUDGE
    makeGuest({ id: "3", status: "CONFIRMED" }),
  ];

  it("computes NOT_SENT/NUDGE/CONFIRMED/ALL counts correctly", () => {
    render(<BroadcastCategoryFilter guests={guests} sharedGuestIds={["2"]} broadcastFilter="NOT_SENT" onFilterChange={vi.fn()} />);
    expect(screen.getByText("📩 Não Enviados").parentElement?.textContent).toContain("1");
    expect(screen.getByText("⏰ Lembretes").parentElement?.textContent).toContain("1");
    expect(screen.getByText("🎉 Confirmados").parentElement?.textContent).toContain("1");
    expect(screen.getByText("📋 Todos").parentElement?.textContent).toContain("3");
  });

  it("shows a checkmark instead of 0 for an empty, non-trivial category", () => {
    const allConfirmed = [makeGuest({ id: "1", status: "CONFIRMED" })];
    render(<BroadcastCategoryFilter guests={allConfirmed} sharedGuestIds={[]} broadcastFilter="ALL" onFilterChange={vi.fn()} />);
    // NOT_SENT count is 0 with guests present overall -> shows a checkmark
    expect(screen.getByText("📩 Não Enviados").parentElement?.textContent).toContain("✅");
  });

  it("calls onFilterChange with the clicked category id", async () => {
    const onFilterChange = vi.fn();
    const user = userEvent.setup();
    render(<BroadcastCategoryFilter guests={guests} sharedGuestIds={[]} broadcastFilter="NOT_SENT" onFilterChange={onFilterChange} />);
    await user.click(screen.getByText("🎉 Confirmados"));
    expect(onFilterChange).toHaveBeenCalledWith("CONFIRMED");
  });

  it("shows a progress label with counted/total text", () => {
    render(<BroadcastCategoryFilter guests={guests} sharedGuestIds={[]} broadcastFilter="CONFIRMED" onFilterChange={vi.fn()} />);
    expect(screen.getByText("1/3 confirmados")).toBeInTheDocument();
  });
});
