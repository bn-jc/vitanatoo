import { expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";
import ParentsSettings from "./ParentsSettings";

function setup(overrides: Partial<Invitation>) {
  const value = { inv: { id: "inv1", parentsText: "Com a bênção dos avós", ...overrides } as Invitation, updateInv: vi.fn() } as unknown as React.ContextType<typeof SettingsContext>;
  const { container } = render(<SettingsContext.Provider value={value}><ParentsSettings /></SettingsContext.Provider>);
  fireEvent.click(container.querySelector(".settings-section-toggle")!);
}

it("says the phrase needs a name, until there's one", () => {
  setup({});
  expect(screen.getByText(/pelo menos um nome/)).toBeInTheDocument();
});

it("doesn't once a parent is named", () => {
  setup({ brideMother: "Luísa" });
  expect(screen.getByLabelText("Mãe da Noiva")).toHaveValue("Luísa");
  expect(screen.queryByText(/pelo menos um nome/)).toBeNull();
});
