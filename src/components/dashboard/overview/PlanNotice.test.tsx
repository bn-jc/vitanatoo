import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn(), posthog: {} }));
const getCurrentUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/users", () => ({ getCurrentUser }));

import PlanNotice from "./PlanNotice";
import { InstanceProvider } from "@/lib/InstanceContext";

const user = { id: "u1", name: "Ana Silva", phone: "841234567", plan: null };
const payTo = { mpesa: { number: "840000000", name: "Vitana Lda" }, emola: { number: "860000000", name: "Vitana Lda" } };
const writeText = vi.fn(async () => {});
const show = (current: object, props: { hasPlan?: boolean; eventTitle?: string } = {}) => {
  getCurrentUser.mockResolvedValue(current);
  return render(
    <InstanceProvider value={{ mode: "platform", sales: { whatsapp: "258862964808", email: null }, photoBase: null }}><PlanNotice hasPlan={false} {...props} /></InstanceProvider>,
  );
};
beforeEach(() => getCurrentUser.mockClear());
beforeEach(() => vi.stubGlobal("navigator", { clipboard: { writeText } }));
afterEach(() => vi.unstubAllGlobals());

describe("<PlanNotice />", () => {
  it("shows where to pay, copies a number, and sends the receipt saying whose account it is", async () => {
    show({ ...user, payTo });
    expect(await screen.findByText("84 000 0000")).toBeInTheDocument();
    expect(screen.getByText("Vitana Lda")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copiar o número e-Mola" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Número copiado"));
    expect(writeText).toHaveBeenCalledWith("860000000");
    const href = decodeURIComponent(screen.getByRole("link", { name: "Enviar comprovativo por WhatsApp" }).getAttribute("href")!);
    expect(href).toContain("wa.me/258862964808");
    expect(href).toContain("Conta: Ana Silva, 84 123 4567");
  });

  it("names each account's holder when they differ", async () => {
    show({ ...user, payTo: { ...payTo, emola: { number: "860000000", name: "Ana Silva" } } });
    expect(await screen.findByText("Vitana Lda")).toBeInTheDocument();
    expect(screen.getByText("Ana Silva")).toBeInTheDocument();
  });

  it("only says to talk to us with no number set", async () => {
    show(user);
    expect(await screen.findByRole("link", { name: "+258 86 296 4808" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("on one invitation, says which it is, whatever plan the account has", async () => {
    show({ ...user, plan: { id: "p1" }, payTo }, { eventTitle: "Domingo" });
    expect(await screen.findByText("Este convite ainda não tem plano.")).toBeInTheDocument();
    expect(decodeURIComponent(screen.getByRole("link", { name: "Enviar comprovativo por WhatsApp" }).getAttribute("href")!)).toContain("Convite: Domingo");
  });

  it("shows nothing with a plan, or where there are no plans", async () => {
    const paid = show(user, { hasPlan: true });
    await waitFor(() => expect(getCurrentUser).toHaveBeenCalled());
    expect(paid.container).toBeEmptyDOMElement();
    const couple = show({ ...user, plan: undefined });
    await waitFor(() => expect(getCurrentUser).toHaveBeenCalledTimes(2));
    expect(couple.container).toBeEmptyDOMElement();
  });
});
