import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Registry from "./Registry";
import { ToastProvider } from "../ui/Toast";
import type { Invitation } from "@/lib/invitations";
import { InviteLayoutContext } from "./InviteLayoutContext";
import type { InviteLayout } from "@/lib/layouts";

const colors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts = { heading: "Serif", body: "Sans" };

function makeInv(overrides: Partial<Invitation> = {}): Invitation {
  return {
    showRegistry: true,
    registryItems: [{ id: "i1", name: "Torradeira" }],
    registryAccounts: [{ id: "a1", type: "MPESA", accountHolder: "Ana", accountNumber: "841234567" }],
    ...overrides,
  } as Invitation;
}

function renderRegistry(inv: Invitation, layout: InviteLayout = "classic") {
  return render(<InviteLayoutContext.Provider value={layout}><ToastProvider><Registry inv={inv} colors={colors} fonts={fonts} /></ToastProvider></InviteLayoutContext.Provider>);
}

describe("<Registry />", () => {
  it("shows accounts and items when there is no reveal date", () => {
    renderRegistry(makeInv());
    expect(screen.getByText("841234567")).toBeInTheDocument();
    expect(screen.getByText("Torradeira")).toBeInTheDocument();
  });

  it.each<InviteLayout>(["classic", "magazine"])("opens a shop link typed without https:// (%s)", (layout) => {
    renderRegistry(makeInv({ registryItems: [{ id: "i1", name: "Torradeira", link: " www.loja.example/x" }] }), layout);
    expect(screen.getByRole("link", { name: /Ver loja/i })).toHaveAttribute("href", "https://www.loja.example/x");
  });

  it.each<InviteLayout>(["classic", "magazine"])("leaves out gifts and accounts never filled in (%s)", (layout) => {
    const blankItem = { id: "i2", name: " " };
    const blankAccount = { id: "a2", type: "IBAN" as const, bankName: "BCI", accountHolder: "", accountNumber: "" };
    const filled = makeInv();
    const { unmount } = renderRegistry({ ...filled, registryItems: [blankItem, ...filled.registryItems, { id: "i3", name: "", link: "https://loja.example" }], registryAccounts: [blankAccount, ...filled.registryAccounts] }, layout);
    expect(screen.getByText("Torradeira")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver loja/i })).toBeInTheDocument();
    expect(screen.queryByText("BCI")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    unmount();
    renderRegistry({ ...filled, registryItems: [blankItem], registryAccounts: [blankAccount] }, layout);
    expect(screen.queryByText(/Alguns itens|contribuição direta/)).not.toBeInTheDocument();
  });

  it("lists the gifts, then the accounts, on invitations with giftsFirst", () => {
    renderRegistry(makeInv({ giftsFirst: true, registryItems: [{ id: "i1", name: "Torradeira", link: "www.loja.example" }, { id: "i2", name: "Copos" }] }));
    expect(screen.getByText("Algumas ideias para o nosso novo lar.")).toBeInTheDocument();
    expect(screen.queryByText(/Alguns itens|contribuição direta/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver loja: Torradeira" })).toHaveAttribute("href", "https://www.loja.example");
    expect(screen.getByRole("button", { name: "Copiar número 841234567" })).toHaveTextContent("Copiar");
    expect(screen.getByText("Copos").compareDocumentPosition(screen.getByText("841234567")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("speaks of the birthday, never of noivos", () => {
    renderRegistry(makeInv({ type: "birthday", registryStore: "Loja", honoreeName: "Anniyah", registryRevealDate: "2999-01-01" } as Partial<Invitation>));
    expect(screen.getByText(/Quem convida partilhará/)).toBeInTheDocument();
    expect(screen.queryByText(/noivos/i)).not.toBeInTheDocument();
  });

  it("shows only a 'coming soon' message before the reveal date", () => {
    renderRegistry(makeInv({ registryRevealDate: new Date(Date.now() + 86400000).toISOString() }));
    expect(screen.getByText(/partilharão a lista de presentes a partir do dia/)).toBeInTheDocument();
    expect(screen.queryByText("841234567")).not.toBeInTheDocument();
    expect(screen.queryByText("Torradeira")).not.toBeInTheDocument();
  });

  it("adds the couple's note under the 'coming soon' message", () => {
    renderRegistry(makeInv({ registryRevealDate: new Date(Date.now() + 86400000).toISOString(), registryRevealNote: "  Também aceitamos presentes no dia.  " }));
    expect(screen.getByText("Também aceitamos presentes no dia.")).toBeInTheDocument();
  });

  it("hides the note once the registry is revealed", () => {
    renderRegistry(makeInv({ registryRevealDate: new Date(Date.now() - 86400000).toISOString(), registryRevealNote: "Em breve!" }));
    expect(screen.queryByText("Em breve!")).not.toBeInTheDocument();
  });

  it("shows the registry once the reveal date has passed", () => {
    renderRegistry(makeInv({ registryRevealDate: new Date(Date.now() - 86400000).toISOString() }));
    expect(screen.getByText("Torradeira")).toBeInTheDocument();
  });

  it("tells guests to go to the shop holding the list, in the couple's names", () => {
    renderRegistry(makeInv({ registryStore: " CASA DAS LOIÇAS ", groomName: "Benjamim", brideName: "Luísa", nameOrder: "bride-first" }));
    expect(screen.getByText(/A nossa lista de presentes encontra-se na/)).toHaveTextContent("encontra-se na CASA DAS LOIÇAS.");
    expect(screen.getByText(/Dirija-se à loja/)).toHaveTextContent("peça a lista em nome dos noivos, Luísa & Benjamim.");
    expect(screen.getByText("Torradeira")).toBeInTheDocument();
  });

  it("says nothing about a shop when there is none", () => {
    renderRegistry(makeInv());
    expect(screen.queryByText(/Dirija-se à loja/)).not.toBeInTheDocument();
  });

  it("keeps the shop hidden until the reveal date", () => {
    renderRegistry(makeInv({ registryStore: "CASA DAS LOIÇAS", registryRevealDate: new Date(Date.now() + 86400000).toISOString() }));
    expect(screen.queryByText(/CASA DAS LOIÇAS/)).not.toBeInTheDocument();
  });

  it("names the bride first unless the couple chose otherwise", () => {
    const { unmount } = renderRegistry(makeInv({ registryStore: "Loja", groomName: "Benjamim", brideName: "Luísa" }));
    expect(screen.getByText(/Dirija-se à loja/)).toHaveTextContent("Luísa & Benjamim.");
    unmount();
    renderRegistry(makeInv({ registryStore: "Loja", groomName: "Benjamim", brideName: "Luísa", nameOrder: "groom-first" }));
    expect(screen.getByText(/Dirija-se à loja/)).toHaveTextContent("Benjamim & Luísa.");
  });
});
