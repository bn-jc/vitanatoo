import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import PlansSection from "./PlansSection";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";

const plan = (over: Partial<AdminPlan>) => ({
  id: "a", name: "Essencial", audience: "", features: ["Convite"], price: 4000, priceMax: null, priceFrom: false, guestLimit: 150, invitationLimit: 1,
  eventType: "wedding", highlighted: false, isPublic: true, position: 0, customers: 0, invitations: 0, ...over,
}) as AdminPlan;
const sent = vi.fn();
let extra: AdminPlan[] = [];
beforeEach(() => {
  sent.mockClear();
  extra = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method !== "GET") sent(init?.method, url, init?.body ? JSON.parse(String(init.body)) : undefined);
    return new Response(JSON.stringify({ plans: [plan({ invitations: 3 }), plan({ id: "b", name: "Completo", position: 1 }), ...extra] }));
  }));
});
afterEach(() => vi.unstubAllGlobals());

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const show = async () => { render(<PlansSection />); await screen.findByText("Completo"); };

describe("<PlansSection />", () => {
  it("only shows the plans: one at a time is edited, and deleting is inside, for one nobody has", async () => {
    await show();
    expect(screen.queryByRole("button", { name: /Apagar|Subir|Descer/ })).toBeNull();
    press("Editar Essencial");
    expect(screen.getByRole("button", { name: "Editar Completo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Novo plano/ })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Apagar/ })).toBeNull();
    press("Cancelar");
    press("Editar Completo");
    press("Apagar este plano");
    expect(sent).not.toHaveBeenCalled();
    press("Apagar");
    await waitFor(() => expect(sent).toHaveBeenCalledWith("DELETE", "/api/admin/plans/b", undefined));
  });

  it("confirms a new price against the one it has, and who has the plan", async () => {
    await show();
    press("Editar Essencial");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Preço (MZN)"), { target: { value: "400" } });
    press("Guardar");
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/Preço4.000 MZN.*400 MZN/);
    expect(dialog).toHaveTextContent(/3 convites/);
    expect(dialog).not.toHaveTextContent("Nome");
    expect(sent).not.toHaveBeenCalled();
    press("Mudar plano");
    await waitFor(() => expect(sent).toHaveBeenCalledWith("PUT", "/api/admin/plans/a", expect.objectContaining({ price: "400" })));
  });

  it("folds the hidden ones away, and leaves them last when the order is saved", async () => {
    extra = [plan({ id: "old", name: "Antigo", isPublic: false, position: 2 })];
    await show();
    expect(screen.getByText("Escondidos (1)").closest("details")).not.toHaveAttribute("open");
    press("Mudar ordem");
    expect(screen.queryByRole("button", { name: "Descer Antigo", hidden: true })).toBeNull();
    press("Descer Essencial");
    press("Guardar ordem");
    await waitFor(() => expect(sent).toHaveBeenCalledTimes(2));
  });

  it("changes the order only once it's saved", async () => {
    await show();
    press("Mudar ordem");
    expect(screen.getByRole("button", { name: "Guardar ordem" })).toBeDisabled();
    press("Descer Essencial");
    press("Cancelar");
    expect(sent).not.toHaveBeenCalled();
    press("Mudar ordem");
    press("Descer Essencial");
    press("Guardar ordem");
    await waitFor(() => expect(sent.mock.calls).toEqual([["PUT", "/api/admin/plans/b", { position: 0 }], ["PUT", "/api/admin/plans/a", { position: 1 }]]));
    expect(await screen.findByRole("button", { name: "Mudar ordem" })).toBeInTheDocument();
  });
});
