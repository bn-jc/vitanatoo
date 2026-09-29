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
    expect(screen.getByRole("heading", { level: 1, name: "Casamento" })).toBeInTheDocument();
    expect(screen.getByText("Armando Macamo")).toBeInTheDocument();
    expect(screen.queryByText("Nélson & Sheila")).not.toBeInTheDocument();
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
});
