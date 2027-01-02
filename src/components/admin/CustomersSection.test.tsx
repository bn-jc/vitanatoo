import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import CustomersSection from "./CustomersSection";
import UnsavedGuard from "./UnsavedGuard";
import { findCustomers, type AdminCustomer, type CustomerFilter, type CustomerSort } from "@/lib/admin-customers";
import { useAdminCustomers } from "@/hooks/admin/useAdminCustomers";
import type { AdminPlan } from "@/hooks/admin/useAdminPlans";

const customer = (over: Partial<AdminCustomer>): AdminCustomer => ({
  id: "u1", handle: "luisa", name: "Luísa Chambule", phone: "841002222", extraPhones: [], isAdmin: false, email: null,
  createdAt: "2026-12-01T00:00:00Z", planId: null, planGrantedAt: null, invitations: [], ...over,
});
const plans = [{ id: "p1", name: "Essencial", price: 4000, priceMax: null, priceFrom: false }] as AdminPlan[];

// The server, near enough: the real search over these customers, and what each change does to them.
let customers: AdminCustomer[] = [];
let answer: (url: string, body: Record<string, string>) => Response | void = () => {};
const sent = vi.fn();
const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
  const url = new URL(input, "https://x.test");
  if (init?.method) {
    const body = JSON.parse(String(init.body ?? "{}"));
    sent(init.method, url.pathname, body);
    return answer(url.pathname, body) ?? new Response("{}");
  }
  const p = (key: string) => url.searchParams.get(key) ?? "";
  const all = customers.filter((c) => c.id !== p("not"));
  const { ids, matching, counts } = findCustomers(all, { search: p("q"), filter: p("filter") as CustomerFilter, plan: p("plan"), sort: p("sort") as CustomerSort }, { take: Number(p("take")), keep: p("keep"), today: "2026-12-27" });
  return new Response(JSON.stringify({ total: all.length, matching, counts, customers: ids.map((id) => all.find((c) => c.id === id)) }));
});

const Page = ({ planList }: { planList: AdminPlan[] }) => {
  const list = useAdminCustomers({ onSignedOut: () => {} });
  return <UnsavedGuard><CustomersSection list={list} siteHost="x.test" siteUrl="https://x.test" plans={planList} /></UnsavedGuard>;
};
const show = async (list: AdminCustomer[], planList = plans) => {
  customers = list;
  render(<Page planList={planList} />);
  await screen.findByRole("searchbox");
};
const row = (name: RegExp) => screen.getByRole("button", { name });
const findRow = (name: RegExp) => screen.findByRole("button", { name });
const names = () => [...document.querySelectorAll(".admin-row-who > :first-child")].map((el) => el.textContent);
/** Presses a button in the confirmation that's open. */
const confirm = (name: string) => fireEvent.click([...screen.getByRole("alertdialog").querySelectorAll("button")].find((b) => b.textContent === name)!);
const change = () => fireEvent.click(row(/^Alterar conta$/));
const many = (n: number) => Array.from({ length: n }, (_, i) => customer({ id: `c${i}`, name: `Cliente ${i}`, handle: `c-${i}`, phone: String(850000000 + i) }));

beforeEach(() => { sent.mockClear(); answer = () => {}; vi.stubGlobal("fetch", fetchMock); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("CustomersSection", () => {
  it("finds a customer by search and filter, and says when nobody matches", async () => {
    await show([customer({}), customer({ id: "u2", handle: "rui", name: "Rui Matsinhe", phone: "841003333", planId: "p1" })]);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "luisa" } });
    await waitFor(() => expect(names()).toEqual(["Luísa Chambule"]));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "84 100 3333" } });
    fireEvent.click(await findRow(/^Plano Grátis 0/));
    expect(await screen.findByText("Nenhum cliente encontrado.")).toBeTruthy();
    fireEvent.click(row(/Mostrar todos/));
    expect(await findRow(/Rui/)).toBeTruthy();
  });

  it("shows 25 at a time, and searches the rest too", async () => {
    await show(many(60));
    expect(names()).toHaveLength(25);
    expect(screen.getByText("25 de 60")).toBeTruthy();
    fireEvent.click(row(/^Mostrar mais 25/));
    await waitFor(() => expect(names()).toHaveLength(50));
    await waitFor(() => expect(document.activeElement).toBe(row(/^Cliente 25 /)));
    fireEvent.click(row(/^Mostrar mais 10/));
    await waitFor(() => expect(names()).toHaveLength(60));
    expect(screen.queryByRole("button", { name: /Mostrar mais/ })).toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "cliente 59" } });
    await waitFor(() => expect(names()).toEqual(["Cliente 59"]));
  });

  it("orders by the next event, and shows one plan's customers", async () => {
    const on = (day: string) => [{ id: day, title: "Festa", status: "PUBLISHED", eventDate: `${day}T00:00:00.000Z`, guests: 1 } as AdminCustomer["invitations"][number]];
    await show([
      customer({ id: "a", name: "Sem data" }), customer({ id: "b", name: "Já foi", invitations: on("2020-01-02") }),
      customer({ id: "c", name: "Longe", planId: "p1", invitations: on("2099-05-02") }), customer({ id: "d", name: "Perto", invitations: on("2098-01-02") }),
    ]);
    fireEvent.change(screen.getByLabelText("Ordenar por"), { target: { value: "event" } });
    await waitFor(() => expect(names()).toEqual(["Perto", "Longe", "Sem data", "Já foi"]));
    expect(row(/^Longe/).textContent).toMatch(/2099/);
    expect(row(/^Já foi/).textContent).toMatch(/Sem evento marcado/);
    fireEvent.change(screen.getByLabelText("Plano"), { target: { value: "p1" } });
    await waitFor(() => expect(names()).toEqual(["Longe"]));
  });

  describe("an event's plan", () => {
    const list = [{ ...plans[0], eventType: null, guestLimit: 150, invitationLimit: 1 }, { ...plans[0], id: "p2", name: "Aniversário", eventType: "birthday", guestLimit: 60, invitationLimit: 1 }] as AdminPlan[];
    const sabado = { id: "i1", title: "Sábado", type: "wedding", status: "DRAFT", brideName: "Ana", groomName: "Rui", guests: 40, people: 80, planId: null, extraGuests: 0, extraDateOfId: null } as AdminCustomer["invitations"][number];
    const field = () => screen.getByLabelText("Plano deste evento") as HTMLSelectElement;

    it("is given once saved, with the extra people paid for, and keeps the row in sight", async () => {
      await show([customer({ invitations: [sabado] })], list);
      answer = () => { customers = [customer({ invitations: [{ ...sabado, planId: "p1", extraGuests: 75 }] })]; };
      fireEvent.click(row(/^Plano Grátis 1/));
      fireEvent.click(row(/^Luísa/));
      fireEvent.click(row(/Dar plano de "Sábado"/));
      expect([...field().options].map((o) => o.value)).toEqual(["", "p1"]); // a wedding can't have the birthday one
      fireEvent.change(field(), { target: { value: "p1" } });
      fireEvent.change(screen.getByLabelText("Pessoas a mais que pagou"), { target: { value: "75" } });
      expect(sent).not.toHaveBeenCalled();
      fireEvent.click(row(/Guardar plano/));
      expect(sent).not.toHaveBeenCalled();
      expect(screen.getByRole("alertdialog").textContent).toMatch(/Grátis.*Essencial.*Até 100.*Até 225/);
      confirm("Dar plano");
      expect(await screen.findByText("Guardado.")).toBeTruthy();
      expect(screen.queryByRole("button", { name: /Mudar plano/ })).toBeNull(); // only with "Alterar conta" on
      expect(sent).toHaveBeenCalledWith("PUT", "/api/admin/invitations/i1/plan", { planId: "p1", extraGuests: 75 });
      expect(screen.getByText(/80 de 225 pessoas/)).toBeTruthy();
      expect(row(/^Plano Grátis 0/).getAttribute("aria-pressed")).toBe("true");
    });

    it("can be another date of the same couple's event, never of someone else's", async () => {
      const paid = { ...sabado, planId: "p1" };
      await show([customer({ invitations: [paid, { ...sabado, id: "i2", title: "Domingo", brideName: "ANA " }, { ...paid, id: "i3", title: "Outros noivos", brideName: "Marta" }] })], list);
      fireEvent.click(row(/^Luísa/));
      fireEvent.click(row(/Dar plano de "Domingo"/));
      expect([...field().options].map((o) => o.value)).toEqual(["", "p1", "date:i1"]);
      fireEvent.change(field(), { target: { value: "date:i1" } });
      fireEvent.click(row(/Guardar plano/));
      confirm("Dar plano");
      await waitFor(() => expect(sent).toHaveBeenCalledWith("PUT", "/api/admin/invitations/i2/plan", { extraDateOfId: "i1" }));
    });

    it("asks before it's taken away, and shows what the server refuses", async () => {
      await show([customer({ invitations: [{ ...sabado, planId: "p1" }] })], list);
      fireEvent.click(row(/^Luísa/));
      change();
      fireEvent.click(row(/Mudar plano de "Sábado"/));
      expect((row(/Guardar plano/) as HTMLButtonElement).disabled).toBe(true); // nothing to save yet
      fireEvent.change(field(), { target: { value: "" } });
      fireEvent.click(row(/Retirar plano/));
      expect(sent).not.toHaveBeenCalled();
      answer = () => new Response('{"error":"Não dá."}', { status: 409 });
      confirm("Retirar plano");
      await waitFor(() => expect(sent).toHaveBeenCalledWith("PUT", "/api/admin/invitations/i1/plan", { planId: null, extraGuests: 0 }));
      expect(await screen.findByText("Não dá.")).toBeTruthy();
    });

    it("the account's own, from before, can only be taken away", async () => {
      await show([customer({ planId: "p1" })], list);
      fireEvent.click(row(/^Luísa/));
      expect(screen.getByText(/Ainda cobre 1 convite novo/)).toBeTruthy();
      change();
      fireEvent.click(row(/Retirar da conta/));
      expect(sent).not.toHaveBeenCalled();
      confirm("Retirar plano");
      await waitFor(() => expect(sent).toHaveBeenCalledWith("DELETE", "/api/admin/customers/u1/plan", {}));
    });
  });

  it("only shows an open account until \"Alterar conta\", and again once it's closed", async () => {
    const inv = { id: "i1", title: "Sábado", type: "wedding", status: "DRAFT", guests: 1, people: 1, planId: "p1", extraGuests: 0 } as AdminCustomer["invitations"][number];
    await show([customer({ planId: "p1", extraPhones: ["841003333"], invitations: [inv] })]);
    const risky = () => screen.queryAllByRole("button", { name: /^(Retirar|Tornar|Adicionar número|Mudar|Mover)/ }).length;
    fireEvent.click(row(/^Luísa/));
    expect(risky()).toBe(0);
    change();
    expect(risky()).toBe(7);
    fireEvent.click(row(/^Concluir$/));
    expect(risky()).toBe(0);
    change();
    fireEvent.click(row(/^Luísa/));
    fireEvent.click(row(/^Luísa/));
    expect(risky()).toBe(0);
  });

  it("changes one account at a time, says whose, and asks before typed text is lost", async () => {
    await show([customer({}), customer({ id: "u2", handle: "rui", name: "Rui Matsinhe", phone: "841003333" })]);
    fireEvent.click(row(/^Luísa/));
    change();
    expect(screen.getByText(/A alterar a conta de/).textContent).toMatch(/Luísa Chambule/);
    fireEvent.click(row(/Mudar endereço/));
    fireEvent.change(screen.getByLabelText(/O novo endereço/), { target: { value: "outro" } });
    fireEvent.click(row(/^Rui/));
    change();
    confirm("Cancelar");
    expect(screen.getByLabelText(/O novo endereço/)).toHaveValue("outro");
    change();
    confirm("Sair sem guardar");
    expect(screen.getAllByText(/A alterar a conta de/)).toHaveLength(1);
    expect(screen.getByText(/A alterar a conta de/).textContent).toMatch(/Rui/);
    fireEvent.click(row(/^Concluir$/));
    expect(screen.queryByRole("alertdialog")).toBeNull(); // nothing typed, nothing to ask
    fireEvent.click(screen.getAllByRole("button", { name: /^Alterar conta$/ })[1]);
    fireEvent.click(row(/Mudar endereço/));
    fireEvent.change(screen.getByLabelText(/O novo endereço/), { target: { value: "outro" } });
    fireEvent.click(row(/^Concluir$/));
    confirm("Sair sem guardar");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByText(/A alterar a conta de/)).toBeNull();
  });

  it("marks and finds who has another day waiting for its plan", async () => {
    const day = { id: "i2", title: "Domingo", type: "wedding", status: "DRAFT", guests: 0, people: 0, extraDateOfId: "i1", planId: null, eventDate: "2099-05-02T00:00:00.000Z" } as AdminCustomer["invitations"][number];
    await show([customer({ invitations: [day] }), customer({ id: "u2", name: "Rui", phone: "841003333" })]);
    expect(row(/^Luísa/).textContent).toMatch(/Outro dia por pagar.*2099/);
    fireEvent.click(row(/^Outro dia por pagar 1/));
    await waitFor(() => expect(names()).toEqual(["Luísa Chambule"]));
  });

  it("asks before a number can log in to the account, starting on Cancelar", async () => {
    await show([customer({})]);
    fireEvent.click(row(/^Luísa/));
    change();
    fireEvent.click(row(/Adicionar número/));
    const field = screen.getByLabelText(/Quem tiver este número/);
    fireEvent.change(field, { target: { value: "84 100" } });
    fireEvent.click(row(/^Adicionar$/));
    expect(screen.getByRole("alert").textContent).toMatch(/inválido/);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    fireEvent.change(field, { target: { value: "841003333" } });
    fireEvent.click(row(/^Adicionar$/));
    expect(screen.getByRole("alertdialog").textContent).toMatch(/84 100 3333/);
    expect(document.activeElement?.textContent).toBe("Cancelar");
    expect(sent).not.toHaveBeenCalled();
    confirm("Adicionar");
    await waitFor(() => expect(sent).toHaveBeenCalledWith("POST", "/api/admin/customers/u1/phones", { phone: "841003333" }));
  });

  it("changes the address, and says what's wrong with one that can't be used", async () => {
    await show([customer({})]);
    fireEvent.click(row(/Luísa/));
    expect(screen.getByText("x.test/luisa")).toBeTruthy();
    change();
    fireEvent.click(row(/Mudar endereço/));
    const field = screen.getByLabelText(/O novo endereço/);
    fireEvent.change(field, { target: { value: "luísa e ben" } });
    fireEvent.click(row(/^Guardar$/));
    expect(screen.getByRole("alert").textContent).toMatch(/sem acentos/);
    expect(sent).not.toHaveBeenCalled();
    answer = () => new Response('{"error":"Este endereço já está em uso."}', { status: 409 });
    fireEvent.change(field, { target: { value: "rui" } });
    fireEvent.click(row(/^Guardar$/));
    expect(sent).not.toHaveBeenCalled();
    confirm("Mudar");
    expect(await screen.findByText("Este endereço já está em uso.")).toBeTruthy();
    answer = (_, body) => { customers = [customer({ handle: body.handle })]; };
    fireEvent.change(field, { target: { value: " Luisa-e-Ben " } });
    await waitFor(() => fireEvent.click(row(/^Guardar$/)));
    confirm("Mudar");
    expect(await screen.findByText("x.test/luisa-e-ben")).toBeTruthy();
    expect(sent).toHaveBeenLastCalledWith("PUT", "/api/admin/customers/u1/handle", { handle: "luisa-e-ben" });
    expect(screen.getByText(/Endereço mudado/)).toBeTruthy();
    expect(document.activeElement).toBe(row(/Mudar endereço/));
  });

  describe("moving an invitation", () => {
    const draft = { id: "i1", title: "Anos da Ayla", type: "birthday", status: "DRAFT", guests: 2, people: 80 } as AdminCustomer["invitations"][number];
    const owner = customer({ invitations: [draft] });
    const rui = customer({ id: "u2", handle: "rui", name: "Rui Matsinhe", phone: "841003333" });
    const pick = async (name: RegExp) => fireEvent.click(await screen.findByRole("radio", { name }));
    const start = () => { fireEvent.click(row(/^Luísa/)); change(); fireEvent.click(row(/Mover para outro cliente/)); };

    it("goes to the customer picked, once confirmed, warning when they have no plan", async () => {
      await show([{ ...owner, invitations: [{ ...draft, status: "PUBLISHED" }] }, rui]);
      start();
      fireEvent.change(screen.getByLabelText("Mover para a conta de"), { target: { value: "matsinhe" } });
      await pick(/Rui Matsinhe/);
      expect(screen.getByText(/Continua publicado/)).toBeTruthy();
      fireEvent.click(row(/Mover convite/));
      expect(sent).not.toHaveBeenCalled();
      expect(screen.getByRole("alertdialog").textContent).toMatch(/fica no plano Grátis na conta de Rui Matsinhe/);
      fireEvent.click(row(/^Mover$/));
      await waitFor(() => expect(row(/^Rui Matsinhe/).getAttribute("aria-expanded")).toBe("true"));
      expect(sent).toHaveBeenCalledWith("POST", "/api/admin/invitations/i1/move", { customerId: "u2" });
    });

    it("goes on to the new owner's row, even when a filter would hide it or it's further down", async () => {
      const last = { ...rui, planId: "p1" };
      await show([owner, ...many(40), last]);
      answer = () => { customers = [{ ...owner, invitations: [] }, ...many(40), { ...last, invitations: [draft] }]; };
      fireEvent.click(row(/^Plano Grátis 41/));
      start();
      fireEvent.change(screen.getByLabelText("Mover para a conta de"), { target: { value: "rui" } });
      await pick(/Rui/);
      fireEvent.click(row(/Mover convite/));
      fireEvent.click(row(/^Mover$/));
      const message = await screen.findByText(/"Anos da Ayla" está agora nesta conta/);
      await waitFor(() => expect(document.activeElement).toBe(message));
      expect(row(/^Rui Matsinhe/).getAttribute("aria-expanded")).toBe("true");
      fireEvent.click(row(/^Plano Grátis 41/));
      await waitFor(() => expect(screen.queryByRole("button", { name: /^Rui Matsinhe/ })).toBeNull());
    });

    it("says nothing of plans when a paid one goes with it", async () => {
      await show([{ ...owner, invitations: [{ ...draft, planId: "p1", extraGuests: 0 }] }, rui]);
      start();
      await pick(/Rui/);
      expect(screen.queryByText(/fica no plano Grátis/)).toBeNull();
      expect((row(/Mover convite/) as HTMLButtonElement).disabled).toBe(false);
    });

    it("keeps whoever is picked in sight, says how many more there are, and gives the focus back on Cancelar", async () => {
      await show([owner, ...many(8)]);
      start();
      await pick(/Cliente 0/);
      expect(screen.getAllByRole("radio")).toHaveLength(5);
      expect(screen.getByText(/E mais 3/)).toBeTruthy();
      fireEvent.change(screen.getByLabelText("Mover para a conta de"), { target: { value: "850000007" } });
      await waitFor(() => expect(screen.getAllByRole("radio")).toHaveLength(2));
      fireEvent.click(row(/^Cancelar$/));
      expect(document.activeElement).toBe(row(/Mover para outro cliente/));
    });
  });

  it("offers no extra numbers or handover on one of our own accounts", async () => {
    await show([customer({ isAdmin: true })]);
    fireEvent.click(row(/Luísa/));
    change();
    expect(screen.queryByRole("button", { name: /Adicionar número/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Copiar mensagem/ })).toBeNull();
    expect(screen.getByText(/conta de administração/)).toBeTruthy();
  });
});
