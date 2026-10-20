import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BulkSendProgressModal from "./BulkSendProgressModal";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

describe("<BulkSendProgressModal />", () => {
  const guests = [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" })];

  it("shows a Cancel button while running", async () => {
    const onCancel = vi.fn();
    const user = userEvent.setup();
    render(
      <BulkSendProgressModal
        guests={guests}
        statuses={{ "1": "sent", "2": "sending" }}
        running
        done={false}
        sentCount={1}
        failedCount={0}
        onCancel={onCancel}
        onClose={vi.fn()}
        onRetryFailed={vi.fn()}
      />
    );
    await user.click(screen.getByText("Cancelar"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("shows a retry-failed button when done with failures, and Close otherwise", () => {
    render(
      <BulkSendProgressModal
        guests={guests}
        statuses={{ "1": "sent", "2": "failed" }}
        running={false}
        done
        sentCount={1}
        failedCount={1}
        onCancel={vi.fn()}
        onClose={vi.fn()}
        onRetryFailed={vi.fn()}
      />
    );
    expect(screen.getByText(/Tentar Novamente \(1\)/)).toBeInTheDocument();
    expect(screen.getByText("Fechar")).toBeInTheDocument();
  });

  it("calls onRetryFailed when the retry button is clicked", async () => {
    const onRetryFailed = vi.fn();
    const user = userEvent.setup();
    render(
      <BulkSendProgressModal
        guests={guests}
        statuses={{ "1": "sent", "2": "failed" }}
        running={false}
        done
        sentCount={1}
        failedCount={1}
        onCancel={vi.fn()}
        onClose={vi.fn()}
        onRetryFailed={onRetryFailed}
      />
    );
    await user.click(screen.getByText(/Tentar Novamente/));
    expect(onRetryFailed).toHaveBeenCalled();
  });
});

describe("<BulkSendProgressModal /> pacing", () => {
  it("counts down to the next message while waiting between guests", () => {
    const guests = [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" })];
    render(
      <BulkSendProgressModal
        guests={guests}
        statuses={{ "1": "sent", "2": "queued" }}
        running
        done={false}
        sentCount={1}
        failedCount={0}
        nextSendAt={Date.now() + 75_000}
        onCancel={vi.fn()}
        onClose={vi.fn()}
        onRetryFailed={vi.fn()}
      />
    );
    expect(screen.getByText(/Próxima mensagem em 1:15/)).toBeTruthy();
    expect(screen.getByText(/Mantenha esta página aberta/)).toBeTruthy();
  });
});
