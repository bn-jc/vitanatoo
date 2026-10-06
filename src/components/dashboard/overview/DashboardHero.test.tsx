import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import DashboardHero from "./DashboardHero";
import { getTemplate } from "@/lib/templates";
import type { Invitation } from "@/lib/invitations";

const tmpl = getTemplate("onyx");
const inv = (over: Partial<Invitation> = {}) =>
  ({ id: "inv1", slug: "sabado", brideName: "Ana", groomName: "João", status: "DRAFT", eventDate: "2026-11-14T15:00:00.000Z", ...over }) as Invitation;
const renderHero = (i: Invitation) =>
  render(<DashboardHero inv={i} tmpl={tmpl} id="inv1" stats={[]} onShare={() => {}} copiedLink={false} />);

describe("<DashboardHero /> cover", () => {
  it("shows the couple's cover photo when one is set", () => {
    const { container } = renderHero(inv({ splashImage: "https://cdn.example/capa.jpg" }));
    expect(container.querySelector(".dash-hero-image img")).toHaveAttribute("src", "https://cdn.example/capa.jpg");
    expect(screen.queryByText("Adicionar foto de capa")).not.toBeInTheDocument();
  });

  it("without a cover, shows the invitation's colours (no stock photo) and a link to add one", () => {
    const { container } = renderHero(inv({ customColors: { primary: "#112233" } }));
    expect(container.querySelector(".dash-hero-image img")).toBeNull();
    const bg = (container.querySelector(".dash-hero-placeholder") as HTMLElement).style.background;
    expect(bg).toContain("linear-gradient");
    expect(bg).toContain("#112233"); // custom primary wins over the template's
    expect(screen.getByRole("link", { name: /Adicionar foto de capa/ })).toHaveAttribute("href", "/dashboard/inv1/settings/media#cover");
  });
});
