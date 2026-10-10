import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Registry from "./Registry";
import { ToastProvider } from "../ui/Toast";
import type { Invitation } from "@/lib/invitations";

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

function renderRegistry(inv: Invitation) {
  return render(<ToastProvider><Registry inv={inv} colors={colors} fonts={fonts} /></ToastProvider>);
}

describe("<Registry />", () => {
  it("shows accounts and items when there is no reveal date", () => {
    renderRegistry(makeInv());
    expect(screen.getByText("841234567")).toBeInTheDocument();
    expect(screen.getByText("Torradeira")).toBeInTheDocument();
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
});
