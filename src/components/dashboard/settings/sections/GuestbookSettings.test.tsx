import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";

vi.mock("@/lib/invitations", () => ({ getInvitations: vi.fn() }));

import { getInvitations } from "@/lib/invitations";
import GuestbookSettings from "./GuestbookSettings";

function setup(overrides: Partial<Invitation>) {
  const updateInv = vi.fn();
  const value = {
    inv: { id: "inv1", title: "Sábado", showGuestbook: true, ...overrides } as Invitation,
    updateInv,
  } as unknown as React.ContextType<typeof SettingsContext>;
  const { container } = render(<SettingsContext.Provider value={value}><GuestbookSettings /></SettingsContext.Provider>);
  fireEvent.click(container.querySelector(".settings-section-toggle")!);
  return { updateInv };
}

const share = "Partilhar o mural com os outros convites";

beforeEach(() => vi.mocked(getInvitations).mockReset());

describe("GuestbookSettings sharing", () => {
  it("offers sharing the mural with another invitation, and saves it", async () => {
    vi.mocked(getInvitations).mockResolvedValue([{ id: "inv1", title: "Sábado" }, { id: "inv2", title: "Domingo" }] as never);
    const { updateInv } = setup({});
    fireEvent.click(await screen.findByRole("switch", { name: share }));
    expect(updateInv).toHaveBeenCalledWith({ shareGuestbook: true });
  });

  it("names the invitations it's shared with", async () => {
    vi.mocked(getInvitations).mockResolvedValue([
      { id: "inv1", title: "Sábado", shareGuestbook: true },
      { id: "inv2", title: "Domingo", shareGuestbook: true },
      { id: "inv3", title: "Civil", shareGuestbook: false },
    ] as never);
    setup({ shareGuestbook: true });
    expect(await screen.findByText("Partilhado com Domingo.")).toBeInTheDocument();
  });

  it("doesn't offer it with only one invitation", async () => {
    vi.mocked(getInvitations).mockResolvedValue([{ id: "inv1", title: "Sábado" }] as never);
    setup({});
    await screen.findByRole("switch", { name: "Aprovar as mensagens antes de aparecerem" });
    await Promise.resolve();
    expect(screen.queryByRole("switch", { name: share })).toBeNull();
  });
});
