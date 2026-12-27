import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { InstanceProvider, type InstanceInfo } from "@/lib/InstanceContext";

const push = vi.fn();
let params = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => params,
}));
vi.mock("@/lib/posthog-client", () => ({ trackSalesContact: vi.fn() }));
vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));
const getInvitation = vi.fn();
const saveInvitation = vi.fn();
vi.mock("@/lib/invitations", () => ({
  getInvitation: (id: string) => getInvitation(id),
  saveInvitation: (inv: unknown) => saveInvitation(inv),
}));

import TemplatesPage from "./page";

function renderAs(mode: InstanceInfo["mode"], whatsapp: string | null = null) {
  return render(
    <InstanceProvider value={{ mode, sales: { whatsapp, email: null }, photoBase: null }}>
      <TemplatesPage />
    </InstanceProvider>,
  );
}

const card = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

beforeEach(() => {
  push.mockReset();
  getInvitation.mockReset();
  saveInvitation.mockReset();
  params = new URLSearchParams();
});

describe("/templates", () => {
  it("gives each card its real demo, opened in another tab", () => {
    renderAs("marketing", "258841234567");
    const demo = screen.getByRole("link", { name: /Ver o exemplo do modelo Marfim Floral/ });
    expect(demo).toHaveAttribute("href", "/demo-marfim");
    expect(demo).toHaveAttribute("target", "_blank");
  });

  it("asks us for the chosen template on the brand site", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderAs("marketing", "258841234567");
    expect(screen.queryByRole("region", { name: "Modelo escolhido" })).toBeNull();
    fireEvent.click(card("Mpingo Real"));
    expect(card("Mpingo Real")).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /Quero este modelo/ }));
    expect(open.mock.calls[0][0]).toContain(encodeURIComponent("modelo Mpingo Real"));
    open.mockRestore();
  });

  it("only links to the demos on a brand site with no contact set", () => {
    renderAs("marketing");
    expect(screen.queryByRole("button", { name: /^Mpingo Real/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Mpingo Real/ })).toHaveAttribute("href", "/demo-mpingo");
  });

  it("sends the shared app's visitors to create an account, keeping the chosen template", () => {
    renderAs("platform");
    fireEvent.click(card("Mpingo Real"));
    fireEvent.click(screen.getByRole("button", { name: /Criar o meu convite/ }));
    expect(push).toHaveBeenCalledWith(`/criar-conta?next=${encodeURIComponent("/dashboard/new?template=onyx")}`);
  });

  it("changes the owner's invitation, on the shared app too, starting from its current template", async () => {
    params = new URLSearchParams("invId=inv1");
    getInvitation.mockResolvedValue({ id: "inv1", templateId: "marfim" });
    saveInvitation.mockResolvedValue({ id: "inv1" });
    renderAs("platform", "258841234567");
    await waitFor(() => expect(card("Marfim Floral")).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByText("Clássico · Modelo atual")).toBeInTheDocument();
    // The current template needs no saving.
    expect(screen.queryByRole("region", { name: "Modelo escolhido" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Falar no WhatsApp" })).toBeNull();

    fireEvent.click(card("Mpingo Real"));
    fireEvent.click(screen.getByRole("button", { name: /Usar este modelo/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/inv1"));
    expect(saveInvitation).toHaveBeenCalledWith(expect.objectContaining({ id: "inv1", templateId: "onyx" }));
  });

  it("turns on the features of a template built around them", async () => {
    params = new URLSearchParams("invId=inv1");
    getInvitation.mockResolvedValue({ id: "inv1", templateId: "marfim", splashStyle: "seal", coupleNote: "Até já" });
    saveInvitation.mockResolvedValue({ id: "inv1" });
    renderAs("couple");
    await waitFor(() => expect(card("Marfim Floral")).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(card("Portas do Jardim"));
    fireEvent.click(screen.getByRole("button", { name: /Usar este modelo/ }));
    await waitFor(() => expect(saveInvitation).toHaveBeenCalledWith(expect.objectContaining({ templateId: "portas-do-jardim", splashStyle: "gatefold", programStyle: "timeline", coupleNote: "Até já" })));
  });

  it("says so when saving fails", async () => {
    params = new URLSearchParams("invId=inv1");
    getInvitation.mockResolvedValue({ id: "inv1", templateId: "marfim" });
    saveInvitation.mockResolvedValue(null);
    renderAs("couple");
    await waitFor(() => expect(card("Marfim Floral")).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(card("Mpingo Real"));
    fireEvent.click(screen.getByRole("button", { name: /Usar este modelo/ }));
    expect(await screen.findByText("Não foi possível mudar o modelo. Tentem de novo.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
