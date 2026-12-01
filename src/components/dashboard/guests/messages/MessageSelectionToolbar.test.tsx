import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MessageSelectionToolbar from "./MessageSelectionToolbar";

const base = { count: 3, whatsappEligibleCount: 2, onSendWhatsApp: vi.fn(), onMarkManual: vi.fn(), markingManual: false, onClear: vi.fn() };

describe("<MessageSelectionToolbar />", () => {
  it("offers to resend the confirmation only when given the action", async () => {
    const { rerender } = render(<MessageSelectionToolbar {...base} />);
    expect(screen.queryByRole("button", { name: /Reenviar confirmação/ })).not.toBeInTheDocument();

    const onResendConfirmation = vi.fn();
    const user = userEvent.setup();
    rerender(<MessageSelectionToolbar {...base} onResendConfirmation={onResendConfirmation} />);
    await user.click(screen.getByRole("button", { name: "Reenviar confirmação (2)" }));
    expect(onResendConfirmation).toHaveBeenCalledTimes(1);
  });

  it("disables the resend when no selected guest has a phone", () => {
    render(<MessageSelectionToolbar {...base} whatsappEligibleCount={0} onResendConfirmation={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Reenviar confirmação/ })).toBeDisabled();
  });

  it("sends the gift list to the guests it can go to, disabled when none can", async () => {
    const onSendRegistry = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<MessageSelectionToolbar {...base} onSendRegistry={onSendRegistry} registryCount={2} />);
    await user.click(screen.getByRole("button", { name: "Lista de presentes (2)" }));
    expect(onSendRegistry).toHaveBeenCalledTimes(1);

    rerender(<MessageSelectionToolbar {...base} onSendRegistry={onSendRegistry} registryCount={0} />);
    expect(screen.getByRole("button", { name: "Lista de presentes (0)" })).toBeDisabled();
  });

  it("sends the thank-you to the selected guests it can go to, only from the wedding day on", async () => {
    const onSendThankYou = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<MessageSelectionToolbar {...base} onSendThankYou={onSendThankYou} thankYouCount={1} />);
    await user.click(screen.getByRole("button", { name: "Agradecimento (1)" }));
    expect(onSendThankYou).toHaveBeenCalledTimes(1);

    rerender(<MessageSelectionToolbar {...base} onSendThankYou={onSendThankYou} thankYouCount={0} />);
    expect(screen.getByRole("button", { name: "Agradecimento (0)" })).toBeDisabled();

    rerender(<MessageSelectionToolbar {...base} onSendThankYou={onSendThankYou} thankYouCount={2} thankYouOpen={false} />);
    expect(screen.getByRole("button", { name: "Agradecimento (2)" })).toBeDisabled();
  });

  it("has no thank-you button unless given the action", () => {
    render(<MessageSelectionToolbar {...base} />);
    expect(screen.queryByRole("button", { name: /Agradecimento/ })).not.toBeInTheDocument();
  });
});
