import { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";
import { InstanceProvider } from "@/lib/InstanceContext";
import RegistrySettings from "./RegistrySettings";

function Harness({ start }: { start: Partial<Invitation> }) {
  const [inv, setInv] = useState({ id: "inv1", showRegistry: true, registryItems: [], registryAccounts: [], ...start } as unknown as Invitation);
  const value = {
    inv, updateInv: (patch: Partial<Invitation>) => setInv((p) => ({ ...p, ...patch })), setConfirmModal: vi.fn(),
  } as unknown as React.ContextType<typeof SettingsContext>;
  return <SettingsContext.Provider value={value}><RegistrySettings /></SettingsContext.Provider>;
}

function open(start: Partial<Invitation> = {}) {
  const { container } = render(<Harness start={start} />);
  fireEvent.click(container.querySelector(".settings-section-toggle")!);
}

describe("RegistrySettings adding", () => {
  const original = Element.prototype.scrollIntoView;
  beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
  afterEach(() => { Element.prototype.scrollIntoView = original; });

  it("goes straight to the new gift, with the button after the last one", () => {
    open({ registryItems: [{ id: "i1", name: "Torradeira" }] });
    const add = screen.getByRole("button", { name: "Adicionar presente" });
    fireEvent.click(add);
    const fields = screen.getAllByLabelText("Presente");
    expect(fields).toHaveLength(2);
    expect(fields[1]).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(fields[1].compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("goes back to a gift still blank instead of adding another", () => {
    open();
    const add = screen.getByRole("button", { name: "Adicionar presente" });
    fireEvent.click(add);
    add.focus();
    fireEvent.click(add);
    expect(screen.getAllByLabelText("Presente")).toHaveLength(1);
    expect(screen.getByLabelText("Presente")).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Presente"), { target: { value: "Bicicleta" } });
    fireEvent.click(add);
    expect(screen.getAllByLabelText("Presente")).toHaveLength(2);
  });

  it("says the empty list isn't on the invitation yet, until something is filled in", () => {
    open();
    expect(screen.getByText(/Aparece no convite quando/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar presente" }));
    fireEvent.change(screen.getByLabelText("Presente"), { target: { value: "Bicicleta" } });
    expect(screen.queryByText(/Aparece no convite quando/)).not.toBeInTheDocument();
  });

  it("does the same for accounts", () => {
    open();
    const add = screen.getByRole("button", { name: "Adicionar conta" });
    fireEvent.click(add);
    fireEvent.click(add);
    expect(screen.getAllByLabelText("Tipo")).toHaveLength(1);
    expect(screen.getByLabelText("Tipo")).toHaveFocus();
    fireEvent.change(screen.getByLabelText("Titular"), { target: { value: "Ana" } });
    fireEvent.click(add);
    expect(screen.getAllByLabelText("Tipo")).toHaveLength(2);
  });
});

describe("RegistrySettings gift-list message", () => {
  const show = (start: Partial<Invitation>) => {
    const { container, unmount } = render(
      <InstanceProvider value={{ mode: "platform", sales: { whatsapp: null, email: null }, photoBase: null }}><Harness start={{ type: "wedding", ...start }} /></InstanceProvider>,
    );
    fireEvent.click(container.querySelector(".settings-section-toggle")!);
    return unmount;
  };

  it("is mentioned only when Vitana sends messages for the event", () => {
    const unmount = show({ planId: null });
    expect(screen.getByLabelText(/Loja da lista/)).toBeInTheDocument();
    expect(screen.queryByText(/WhatsApp/)).not.toBeInTheDocument();
    unmount();
    show({ planId: "p1" });
    expect(screen.getByRole("link", { name: "Mensagens › Enviar" })).toBeInTheDocument();
  });
});
