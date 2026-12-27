import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import PlanChooser from "./PlanChooser";
import type { PlanPage, PlanPaymentInfo } from "@/lib/plan-payment-info";
import { DEFAULT_PLANS, isPayableOnline, toPlanInfo } from "@/lib/plans";

const offers = DEFAULT_PLANS.map((p, i) => toPlanInfo({ id: `p${i}`, ...p })).map((p) => ({ ...p, payable: isPayableOnline(p), problem: null as string | null }));
const paid: PlanPaymentInfo = { id: "pay1", planName: "Casamento Essencial", amount: 4000, status: "PAID", method: null, paidAt: "2027-01-01T10:00:00Z", grantedAt: "2027-01-01T10:00:00Z" };

function show(page: Partial<PlanPage>, payment: PlanPaymentInfo | null = null, checkout?: Response) {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "POST") return checkout;
    if (url === "/api/payments") return new Response(JSON.stringify({ plan: null, offers, payments: [], needsDetails: false, held: false, ...page }));
    return new Response(JSON.stringify({ payment }));
  }));
  render(<PlanChooser paymentId={payment?.id ?? null} />);
}
afterEach(() => vi.unstubAllGlobals());

describe("<PlanChooser />", () => {
  it("sells only the plans with one price", async () => {
    show({});
    await screen.findByText("Casamento Essencial");
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([
      expect.stringContaining("Casamento Essencial"), expect.stringContaining("Casamento Completo"),
    ]);
  });

  it("says why a plan doesn't serve, instead of selling it", async () => {
    show({ offers: [{ ...offers[1], problem: "Permite 1 convite, e já tem 2." }] });
    expect(await screen.findByText("Permite 1 convite, e já tem 2.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows why a payment couldn't start, and lets them try again", async () => {
    show({}, null, new Response(JSON.stringify({ error: "Tente de novo." }), { status: 502 }));
    const button = await screen.findByRole("button", { name: /Essencial/ });
    fireEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Tente de novo.");
    expect(button).toBeEnabled();
  });

  it("confirms a payment that gave the plan", async () => {
    show({ plan: offers[1] }, paid);
    expect(await screen.findByText(/O seu plano está ativo/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para os meus convites" })).toHaveAttribute("href", "/dashboard");
  });

  it.each([["back from it", { ...paid, status: "REVIEW", grantedAt: null } as PlanPaymentInfo], ["on a later visit", null]])(
    "takes no more money while a payment waits for us, %s", async (_when, payment) => {
      show({ held: true }, payment);
      await waitFor(() => expect(screen.getAllByText(/falta acertar o plano/)).toHaveLength(1));
      for (const button of await screen.findAllByRole("button")) expect(button).toBeDisabled();
    });
});
