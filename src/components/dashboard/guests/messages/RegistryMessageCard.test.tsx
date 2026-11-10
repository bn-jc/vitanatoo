import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Guest, Invitation } from "@/lib/invitations";
import RegistryMessageCard from "./RegistryMessageCard";

const inv = (overrides: Partial<Invitation> = {}) =>
  ({ id: "inv1", registryStore: "CASA DAS LOIÇAS", showRegistry: true, ...overrides }) as Invitation;

const guests = [
  { id: "g1", name: "Ana", phone: "841000001", status: "CONFIRMED" },
  { id: "g2", name: "Rui", phone: "841000002", status: "PENDING", lastMessageStatus: "SENT" },
  { id: "g3", name: "Sara", phone: "841000003", status: "CONFIRMED", registryNotifiedAt: "2026-11-09T19:00:00Z" },
  { id: "g4", name: "Tó", phone: "841000004", status: "PENDING" },
] as Guest[];

function setup(invitation = inv(), onSaveStore = vi.fn().mockResolvedValue(true)) {
  const onSend = vi.fn();
  render(<RegistryMessageCard inv={invitation} guests={guests} onSaveStore={onSaveStore} onSend={onSend} />);
  return { onSend, onSaveStore, user: userEvent.setup() };
}

describe("<RegistryMessageCard />", () => {
  it("sends to everyone who can get it and hasn't, in one click", async () => {
    const { onSend, user } = setup();
    expect(screen.getByText(/Já enviada a 1 convidado\./)).toBeInTheDocument();
    expect(screen.getByText(/1 convidado sem resposta ainda não recebeu o convite/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enviar a 2 convidados" }));
    expect(onSend).toHaveBeenCalledWith([guests[0], guests[1]], 1);
  });

  it("asks for the shop right there, showing how it reads, and saves it", async () => {
    const { onSaveStore, user } = setup(inv({ registryStore: "" }));
    expect(screen.queryByRole("button", { name: /Enviar a/ })).not.toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Loja da lista de presentes" }), "Casa das Loiças");
    expect(screen.getByText(/Os convidados vão ler/)).toHaveTextContent("disponível na Casa das Loiças, em nome dos noivos");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSaveStore).toHaveBeenCalledWith("Casa das Loiças");
  });

  it("says why it can't go yet, with a link to fix it", () => {
    setup(inv({ showRegistry: false }));
    expect(screen.getByText(/A lista está desligada no convite/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ligar/ })).toHaveAttribute("href", "/dashboard/inv1/settings/registry#registry");
    expect(screen.queryByRole("button", { name: /Enviar a/ })).not.toBeInTheDocument();
  });
});

describe("<RegistryMessageCard /> while changing the shop", () => {
  it("hides the send until the new name is saved", async () => {
    const user = userEvent.setup();
    render(<RegistryMessageCard inv={inv()} guests={guests} onSaveStore={vi.fn().mockResolvedValue(true)} onSend={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Alterar" }));
    expect(screen.queryByRole("button", { name: /Enviar a/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("button", { name: "Enviar a 2 convidados" })).toBeInTheDocument();
  });
});

describe("<RegistryMessageCard /> narrowed to a guest group", () => {
  it("names the group on the button", () => {
    render(<RegistryMessageCard inv={inv()} guests={guests} groupName="Amigos" onSaveStore={vi.fn()} onSend={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Enviar a 2 convidados de Amigos" })).toBeInTheDocument();
  });
});
