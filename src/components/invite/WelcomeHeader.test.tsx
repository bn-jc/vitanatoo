import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import WelcomeHeader from "./WelcomeHeader";
import type { Invitation } from "@/lib/invitations";

const inv = {
  id: "inv1", brideName: "Sheila", groomName: "Nélson",
  groomFather: "Armando Macamo", brideMother: "Rosa Tembe",
  eventTitle: "Casamento", eventDate: "2026-12-19T15:00:00.000Z", location: "Fortaleza de Maputo",
  splashImage: "https://example.com/cover.jpg", galleryImages: [],
} as unknown as Invitation;
const c = { primary: "#A9784B", secondary: "#D9A566", bg: "#FBF7F2", card: "#FFFFFF", text: "#211B15", muted: "#8A7A68" };
const f = { heading: "Playfair Display", body: "Outfit" };
const base = { inv, c, f, hasParentsDisplay: true, welcomeText: "Convidam-vos para o", formatDate: () => "19 de Dezembro de 2026", onScrollNext: () => {} };

describe("<WelcomeHeader />", () => {
  it("classic: script event title and parents, no couple names", () => {
    render(<WelcomeHeader {...base} layout="classic" />);
    expect(screen.getByRole("heading", { level: 1, name: /^Casamento ?, Nélson & Sheila$/ })).toBeInTheDocument();
    expect(screen.getByText("Armando Macamo")).toBeInTheDocument();
    expect(screen.queryByText("Nélson & Sheila")).not.toBeInTheDocument();
  });

  it("classic with openingNames: the couple, date and venue too", () => {
    render(<WelcomeHeader {...base} inv={{ ...inv, openingNames: true }} layout="classic" />);
    expect(screen.getByText("Nélson & Sheila")).toBeInTheDocument();
    expect(screen.getByText(/19 de Dezembro de 2026/)).toHaveTextContent("Fortaleza de Maputo");
  });

  it.each(["classic", "card"] as const)("%s with compactOpening: no full empty screen before the photos, same words", (layout) => {
    const { container, rerender } = render(<WelcomeHeader {...base} layout={layout} />);
    const text = container.textContent;
    const screenOf = () => container.firstElementChild as HTMLElement;
    expect(screenOf().style.minHeight).toBe("100vh");
    expect(screen.getByRole("button", { name: "Ver os noivos" })).toBeInTheDocument();
    rerender(<WelcomeHeader {...base} inv={{ ...inv, compactOpening: true }} layout={layout} />);
    expect(screenOf().style.minHeight).toBe("0");
    expect(container.textContent).toBe(text);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("editorial: couple names as the headline over the cover photo, with date and venue", () => {
    const { container } = render(<WelcomeHeader {...base} layout="editorial" />);
    expect(screen.getByRole("heading", { level: 1, name: "Nélson & Sheila" })).toBeInTheDocument();
    expect(screen.getByText("Convidam-vos para o Casamento")).toBeInTheDocument();
    expect(screen.getByText(/Fortaleza de Maputo/)).toBeInTheDocument();
    expect(container.querySelector(".invite-welcome-cover")).toHaveAttribute("src", "https://example.com/cover.jpg");
  });

  it("card: the printed card carries the title, couple, date and venue", () => {
    const { container } = render(<WelcomeHeader {...base} layout="card" />);
    const card = container.querySelector(".invite-welcome-card") as HTMLElement;
    expect(card).toBeInTheDocument();
    expect(card).toHaveTextContent("Casamento");
    expect(card).toHaveTextContent("Nélson & Sheila");
    expect(card).toHaveTextContent("19 de Dezembro de 2026");
    expect(card).toHaveTextContent("Fortaleza de Maputo");
  });

  it("addresses the invitation to the guest by name", () => {
    render(<WelcomeHeader {...base} layout="card" guest={{ id: "g1", name: "Maria" } as never} />);
    expect(screen.getByText("Para")).toBeInTheDocument();
    expect(screen.getByText("Maria")).toBeInTheDocument();
  });

  describe("regal (a birthday)", () => {
    const birthday = {
      ...inv, type: "birthday", honoreeName: "Anniyah Ndzalama", honoreePronoun: "ela", honoreeAge: 5,
      eventTitle: "Anniyah", splashImage: "https://example.com/anniyah.jpg", brideName: "", groomName: "",
    } as unknown as Invitation;
    const regal = { ...base, inv: birthday, hasParentsDisplay: false, welcomeText: "Convidamos para o aniversário da" };

    it("puts her photo first and her name as the headline, and her age", () => {
      const { container } = render(<WelcomeHeader {...regal} layout="regal" />);
      const photo = screen.getByRole("img", { name: "Foto de Anniyah Ndzalama" });
      expect(photo).toHaveAttribute("src", "https://example.com/anniyah.jpg");
      expect(screen.getByRole("heading", { level: 1, name: "Anniyah" })).toBeInTheDocument();
      expect(screen.queryByText("Princesa de Deus")).not.toBeInTheDocument();
      expect(screen.getByText("Faz 5 anos")).toBeInTheDocument();
      // Her name is said once: no "Convidamos para…" line above it, and no crown (the cover has it).
      expect(screen.queryByText("Convidamos para o aniversário da")).not.toBeInTheDocument();
      // The photo comes before the name on the page.
      const order = photo.compareDocumentPosition(container.querySelector("h1") as Node);
      expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("shows a crown until there is a photo", () => {
      render(<WelcomeHeader {...regal} inv={{ ...birthday, splashImage: null } as unknown as Invitation} layout="regal" />);
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("is only for birthdays: a wedding asking for it draws as classic", () => {
      render(<WelcomeHeader {...base} layout="regal" />);
      expect(screen.queryByText("Princesa de Deus")).not.toBeInTheDocument();
      expect(screen.getByText("Armando Macamo")).toBeInTheDocument();
    });
  });
});
