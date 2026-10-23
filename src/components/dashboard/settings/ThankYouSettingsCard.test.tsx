import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Invitation } from "@/lib/invitations";
import ThankYouSettingsCard from "./ThankYouSettingsCard";

// The card opens (like every settings section) to show its options.
function renderOpen(ui: React.ReactElement) {
  const result = render(ui);
  fireEvent.click(screen.getByRole("button", { name: /Agradecimento depois do casamento/ }));
  return result;
}

const inv = (overrides: Partial<Invitation> = {}) =>
  ({ id: "inv1", eventDate: "2026-06-20T15:00:00.000Z", thankYouEnabled: true, ...overrides }) as Invitation;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-10T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("<ThankYouSettingsCard />", () => {
  it("hides the options while it's off", () => {
    render(<ThankYouSettingsCard inv={inv({ thankYouEnabled: false })} updateInv={vi.fn()} />);
    expect(screen.queryByLabelText("Quando enviar")).not.toBeInTheDocument();
  });

  it("shows the defaults and the scheduled send day", () => {
    renderOpen(<ThankYouSettingsCard inv={inv()} updateInv={vi.fn()} />);
    expect(screen.getByLabelText("Quando enviar")).toHaveValue("1");
    expect(screen.getByRole("status")).toHaveTextContent("21/06/2026");
    expect(screen.getByText(/confirmaram presença/)).toBeInTheDocument();
  });

  it("asks for a wedding date when there isn't one", () => {
    renderOpen(<ThankYouSettingsCard inv={inv({ eventDate: undefined })} updateInv={vi.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Defina a data do casamento");
  });

  it("updates when it goes out", () => {
    const updateInv = vi.fn();
    renderOpen(<ThankYouSettingsCard inv={inv()} updateInv={updateInv} />);

    fireEvent.change(screen.getByLabelText("Quando enviar"), { target: { value: "7" } });
    expect(updateInv).toHaveBeenCalledWith({ thankYouDaysAfter: 7 });
  });
});
