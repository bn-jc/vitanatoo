import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import CustomersSection from "./CustomersSection";
import type { AdminCustomer } from "@/lib/admin-customers";
import type { AdminPlan, useAdminPlans } from "@/hooks/admin/useAdminPlans";
import PlansSection from "./PlansSection";

const customer = (over: Partial<AdminCustomer>): AdminCustomer => ({
  id: "u1", handle: "luisa", name: "Luísa Chambule", phone: "841002222", extraPhones: [], isAdmin: false, email: null,
  createdAt: "2026-12-01T00:00:00Z", planId: null, planGrantedAt: null, invitations: [], ...over,
});
const plans = [{ id: "p1", name: "Essencial", price: 4000, priceMax: null, priceFrom: false }] as AdminPlan[];
const onPlanChanged = vi.fn(async () => {});
const show = (customers: AdminCustomer[], total = customers.length) =>
  render(<CustomersSection customers={customers} total={total} error={null} siteHost="x.test" siteUrl="https://x.test" plans={plans} onPlanChanged={onPlanChanged} onPhonesChanged={async () => {}} onInvitationMoved={async () => {}} />);
const row = (name: RegExp) => screen.getByRole("button", { name });
const fetchMock = vi.fn(async () => new Response("{}"));

beforeEach(() => { fetchMock.mockClear(); onPlanChanged.mockClear(); vi.stubGlobal("fetch", fetchMock); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("CustomersSection", () => {
  it("finds a customer by search and filter, and says when nobody matches", () => {
    show([customer({}), customer({ id: "u2", handle: "rui", name: "Rui Matsinhe", phone: "841003333", planId: "p1" })]);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "luisa" } });
    expect(row(/Luísa/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Rui/ })).toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "84 100 3333" } });
    fireEvent.click(row(/^Sem plano 0/));
    expect(screen.getByText("Nenhum cliente encontrado.")).toBeTruthy();
    fireEvent.click(row(/Mostrar todos/));
    expect(row(/Rui/)).toBeTruthy();
  });

  it("says when the list doesn't have everyone", () => {
    show([customer({})], 501);
    expect(screen.getByText(/de 501/)).toBeTruthy();
  });

  it("saves a picked plan only when told to", async () => {
    show([customer({})]);
    fireEvent.click(row(/Luísa/));
    fireEvent.change(screen.getByLabelText("Plano"), { target: { value: "p1" } });
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(row(/Guardar plano/));
    await waitFor(() => expect(onPlanChanged).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/customers/u1/plan", expect.objectContaining({ method: "PUT", body: '{"planId":"p1"}' }));
  });

  it("asks before taking a plan away", async () => {
    show([customer({ planId: "p1" })]);
    fireEvent.click(row(/Luísa/));
    fireEvent.change(screen.getByLabelText("Plano"), { target: { value: "" } });
    fireEvent.click(row(/Retirar plano/));
    expect(fetchMock).not.toHaveBeenCalled();
    const dialog = screen.getByRole("alertdialog");
    fireEvent.click([...dialog.querySelectorAll("button")].find((b) => b.textContent === "Retirar plano")!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/admin/customers/u1/plan", expect.objectContaining({ body: '{"planId":null}' })));
  });

  it("moves an invitation to the customer picked, once confirmed", async () => {
    show([
      customer({ invitations: [{ id: "i1", title: "Anos da Ayla", status: "PUBLISHED", guests: 2 } as AdminCustomer["invitations"][number]] }),
      customer({ id: "u2", handle: "rui", name: "Rui Matsinhe", phone: "841003333" }),
    ]);
    fireEvent.click(row(/Luísa/));
    fireEvent.click(row(/Mover para outro cliente/));
    fireEvent.change(screen.getByLabelText("Mover para a conta de"), { target: { value: "matsinhe" } });
    fireEvent.click(screen.getByRole("radio", { name: /Rui Matsinhe/ }));
    expect(screen.getByText(/continua publicado/)).toBeTruthy();
    fireEvent.click(row(/Mover convite/));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog").textContent).toMatch(/Rui Matsinhe ainda não tem plano/);
    fireEvent.click(row(/^Mover$/));
    await waitFor(() => expect(row(/^Rui Matsinhe/).getAttribute("aria-expanded")).toBe("true"));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/invitations/i1/move", expect.objectContaining({ method: "POST", body: '{"customerId":"u2"}' }));
  });

  describe("moving an invitation", () => {
    const draft = { id: "i1", title: "Anos da Ayla", type: "birthday", status: "DRAFT", guests: 2, people: 80 } as AdminCustomer["invitations"][number];
    const owner = customer({ invitations: [draft] });
    const rui = customer({ id: "u2", handle: "rui", name: "Rui Matsinhe", phone: "841003333" });
    const pick = (name: RegExp) => fireEvent.click(screen.getByRole("radio", { name }));
    const start = () => { fireEvent.click(row(/^Luísa/)); fireEvent.click(row(/Mover para outro cliente/)); };

    it("goes on to the new owner's row, even when a filter would hide it", async () => {
      const Page = () => {
        const [list, setList] = useState([owner, { ...rui, planId: "p1" }]);
        return <CustomersSection customers={list} total={2} error={null} siteHost="x.test" siteUrl="https://x.test" plans={plans} onPlanChanged={onPlanChanged} onPhonesChanged={async () => {}}
          onInvitationMoved={async () => setList([{ ...owner, invitations: [] }, { ...rui, planId: "p1", invitations: [draft] }])} />;
      };
      render(<Page />);
      fireEvent.click(row(/^Sem plano 1/));
      start();
      pick(/Rui/);
      fireEvent.click(row(/Mover convite/));
      fireEvent.click(row(/^Mover$/));
      const message = await screen.findByText(/"Anos da Ayla" está agora nesta conta/);
      expect(document.activeElement).toBe(message);
      expect(row(/^Rui Matsinhe/).getAttribute("aria-expanded")).toBe("true");
      fireEvent.click(row(/^Sem plano 1/));
      expect(screen.queryByRole("button", { name: /^Rui Matsinhe/ })).toBeNull();
    });

    it("says at once when the customer's plan doesn't take it", () => {
      const small = [{ ...plans[0], eventType: null, invitationLimit: null, guestLimit: 60 }] as AdminPlan[];
      render(<CustomersSection customers={[owner, { ...rui, planId: "p1" }]} total={2} error={null} siteHost="x.test" siteUrl="https://x.test" plans={small} onPlanChanged={onPlanChanged} onPhonesChanged={async () => {}} onInvitationMoved={async () => {}} />);
      start();
      pick(/Rui/);
      expect(screen.getByText(/mais pessoas do que o plano/)).toBeTruthy();
      expect((row(/Mover convite/) as HTMLButtonElement).disabled).toBe(true);
    });

    it("keeps whoever is picked in sight, says how many more there are, and gives the focus back on Cancelar", () => {
      show([owner, ...Array.from({ length: 8 }, (_, i) => customer({ id: `c${i}`, name: `Cliente ${i}`, phone: `85000000${i}` }))]);
      start();
      expect(screen.getAllByRole("radio")).toHaveLength(5);
      expect(screen.getByText(/E mais 3/)).toBeTruthy();
      pick(/Cliente 0/);
      fireEvent.change(screen.getByLabelText("Mover para a conta de"), { target: { value: "850000007" } });
      expect(screen.getAllByRole("radio")).toHaveLength(2);
      fireEvent.click(row(/^Cancelar$/));
      expect(document.activeElement).toBe(row(/Mover para outro cliente/));
    });
  });

  it("offers no extra numbers or handover on one of our own accounts", () => {
    show([customer({ isAdmin: true })]);
    fireEvent.click(row(/Luísa/));
    expect(screen.queryByRole("button", { name: /Adicionar número/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Copiar mensagem/ })).toBeNull();
    expect(screen.getByText(/conta de administração/)).toBeTruthy();
  });
});

it("keeps the plans closed until asked for", () => {
  const admin = { plans: [{ ...plans[0], features: [], customers: 0, position: 0 }], error: null } as unknown as ReturnType<typeof useAdminPlans>;
  const { rerender } = render(<PlansSection admin={admin} open={false} onToggle={() => {}} />);
  expect(screen.queryByText("Essencial")).toBeNull();
  rerender(<PlansSection admin={admin} open onToggle={() => {}} />);
  expect(screen.getByText("Essencial")).toBeTruthy();
});
