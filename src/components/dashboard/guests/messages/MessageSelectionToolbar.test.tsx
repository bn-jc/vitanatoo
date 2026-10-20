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
});
