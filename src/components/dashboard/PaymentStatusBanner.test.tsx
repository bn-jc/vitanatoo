import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import PaymentStatusBanner from "./PaymentStatusBanner";
import type { Invitation } from "@/lib/invitations";

function makeInvitation(overrides: Partial<Invitation> = {}): Invitation {
  return {
    id: "inv1",
    isPaid: false,
    tier: "tier1",
    status: "DRAFT",
    ...overrides,
  } as Invitation;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T00:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("<PaymentStatusBanner />", () => {
  it("shows 'Plano Ativo' with the tier label for a paid invitation, no action link", () => {
    render(<PaymentStatusBanner inv={makeInvitation({ isPaid: true, tier: "tier3" })} id="inv1" />);
    expect(screen.getByText("Plano Ativo")).toBeInTheDocument();
    expect(screen.getByText("Premium")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("shows 'Pagamento em Validação' with a details link while a payment is pending", () => {
    render(<PaymentStatusBanner inv={makeInvitation({ payment: { status: "PENDING", tier: "tier2" } })} id="inv1" />);
    expect(screen.getByText("Pagamento em Validação")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver Detalhes/ })).toHaveAttribute("href", "/dashboard/inv1/upgrade");
  });

  it("shows the trial countdown while the grace period is active", () => {
    render(<PaymentStatusBanner inv={makeInvitation({ gracePeriodInfo: { isActive: true, remainingMs: 90 * 60 * 1000, gracePeriodHours: 24 } })} id="inv1" />);
    expect(screen.getByText("A explorar gratuitamente")).toBeInTheDocument();
    expect(screen.getByText("Restam 1h e 30m")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ativar Convite/ })).toBeInTheDocument();
  });

  it("formats the countdown in minutes/seconds once under an hour remains", () => {
    render(<PaymentStatusBanner inv={makeInvitation({ gracePeriodInfo: { isActive: true, remainingMs: 65 * 1000, gracePeriodHours: 24 } })} id="inv1" />);
    expect(screen.getByText("Restam 1m e 5s")).toBeInTheDocument();
  });

  it("counts the trial timer down each second", () => {
    render(<PaymentStatusBanner inv={makeInvitation({ gracePeriodInfo: { isActive: true, remainingMs: 5000, gracePeriodHours: 24 } })} id="inv1" />);
    expect(screen.getByText("Restam 5s")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByText("Restam 3s")).toBeInTheDocument();
  });

  it("shows 'Pagamento Rejeitado' once the grace period has ended and the payment was rejected", () => {
    render(
      <PaymentStatusBanner
        inv={makeInvitation({ payment: { status: "REJECTED", tier: "tier1" }, gracePeriodInfo: { isActive: false, remainingMs: 0, gracePeriodHours: 24 } })}
        id="inv1"
      />
    );
    expect(screen.getByText("Pagamento Rejeitado")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Submeter Novamente/ })).toBeInTheDocument();
  });

  it("falls back to 'Convite por Ativar' with no payment and no active grace period", () => {
    render(<PaymentStatusBanner inv={makeInvitation({ gracePeriodInfo: { isActive: false, remainingMs: 0, gracePeriodHours: 24 } })} id="inv1" />);
    expect(screen.getByText("Convite por Ativar")).toBeInTheDocument();
    expect(screen.getByText("Demonstração")).toBeInTheDocument();
  });
});
