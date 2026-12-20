import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import FeatureJourney, { CouplePanel } from "./FeatureJourney";

describe("<FeatureJourney />", () => {
  it("tells it from the guest's side, in three steps", () => {
    render(<FeatureJourney />);
    const steps = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(steps).toEqual([
      "Abrem o convite no telemóvel",
      "Respondem num toque",
      "Veem a sua mesa e a lista de presentes",
    ]);
  });

  it("gives the couple's dashboard its own section heading, then the rest in one list", () => {
    render(<CouplePanel />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("E vocês acompanham tudo no painel");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("E ainda");
    // Four extras, so none sits alone on a row.
    expect(document.querySelectorAll(".journey-more-list li")).toHaveLength(4);
  });

  it("keeps the sample pictures away from screen readers", () => {
    const { container } = render(<><FeatureJourney /><CouplePanel /></>);
    const visuals = container.querySelectorAll(".journey-visual");
    expect(visuals).toHaveLength(4);
    for (const v of visuals) expect(v).toHaveAttribute("aria-hidden", "true");
  });

  it("draws the invitation from the Marfim demo: its photo, names, programme and account", () => {
    const demo = DEMO_INVITATIONS["demo-marfim"];
    const { container } = render(<FeatureJourney />);
    expect(container.querySelector(".invite-mock-photo")).toHaveAttribute("src", demo.splashImage);
    const programme = container.querySelector(".invite-mock-programme")!.textContent;
    for (const m of demo.programItems ?? []) expect(programme).toContain(m.title);
    expect(container.textContent).toContain(demo.registryAccounts![0].accountNumber);
  });

  it("uses the app's own wording: the RSVP form's party line and the table reveal", () => {
    const { container } = render(<><FeatureJourney /><CouplePanel /></>);
    expect(container.textContent).toContain("Este convite é válido para 2 pessoas.");
    expect(container.textContent).toContain("Lugar Reservado!");
    expect(container.textContent).toContain("Enviar a 12 convidados");
  });

  it("leaves the photo out rather than show a broken image when it can't load", () => {
    const { container } = render(<FeatureJourney />);
    fireEvent.error(container.querySelector("img.invite-mock-photo")!);
    expect(container.querySelector("img.invite-mock-photo")).toBeNull();
    // The frame keeps its size and background, so the mock doesn't jump.
    expect(container.querySelector("div.invite-mock-photo")).not.toBeNull();
  });
});
