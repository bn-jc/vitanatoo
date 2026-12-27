import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { InstanceProvider, type InstanceInfo } from "@/lib/InstanceContext";
import { getTemplate } from "@/lib/templates";

vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));

import DemoTemplateCta from "./DemoTemplateCta";

function hrefOn(mode: InstanceInfo["mode"], demoSlug: string, whatsapp: string | null = null) {
  const tmpl = getTemplate("marfim");
  render(
    <InstanceProvider value={{ mode, sales: { whatsapp, email: null }, photoBase: null }}>
      <DemoTemplateCta demoSlug={demoSlug} tmpl={tmpl} c={tmpl.colors} />
    </InstanceProvider>,
  );
  return screen.queryByRole("link")?.getAttribute("href") ?? null;
}

describe("DemoTemplateCta", () => {
  it("copies the demo on a couple's own instance", () => {
    expect(hrefOn("couple", "demo-marfim")).toBe("/dashboard/new/from-demo/demo-marfim");
  });

  it("goes through sign-up on the shared app, keeping the demo, whatever the sales contact", () => {
    expect(hrefOn("platform", "demo-marfim", "258841234567")).toBe("/criar-conta?next=%2Fdashboard%2Fnew%2Ffrom-demo%2Fdemo-marfim");
    expect(screen.getByRole("link", { name: /Usar Este Modelo/ })).toBeInTheDocument();
  });

  it("asks us on the marketing site, naming the right kind of event", () => {
    expect(hrefOn("marketing", "demo-marfim", "258841234567")).toContain(encodeURIComponent("o nosso casamento"));
  });

  it("doesn't call a birthday a wedding", () => {
    const href = hrefOn("marketing", "demo-princesa", "258841234567");
    expect(href).toContain(encodeURIComponent("a nossa festa de aniversário"));
    expect(href).not.toContain("casamento");
  });

  it("isn't there on the marketing site with no contact", () => {
    expect(hrefOn("marketing", "demo-marfim")).toBeNull();
  });
});
