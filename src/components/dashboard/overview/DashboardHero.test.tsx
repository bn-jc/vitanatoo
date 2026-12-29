import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DashboardHero from "./DashboardHero";
import { ToastProvider } from "@/components/ui/Toast";
import { getTemplate } from "@/lib/templates";
import type { Invitation } from "@/lib/invitations";

const tmpl = getTemplate("onyx");
const inv = (over: Partial<Invitation> = {}) =>
  ({ id: "inv1", slug: "sabado", brideName: "Ana", groomName: "João", status: "DRAFT", eventDate: "2026-11-14T15:00:00.000Z", ...over }) as Invitation;
const renderHero = (i: Invitation) =>
  render(<ToastProvider><DashboardHero inv={i} tmpl={tmpl} id="inv1" stats={[]} onShare={() => {}} copiedLink={false} /></ToastProvider>);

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

describe("<DashboardHero /> Exportar PDF", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("fetches the invitation's keepsake PDF and saves it under the server's file name", async () => {
    let finish!: (res: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => { finish = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    const createObjectURL = vi.fn(() => "blob:keepsake");
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    renderHero(inv({ status: "PUBLISHED" }));
    fireEvent.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(fetchMock).toHaveBeenCalledWith("/api/invitations/inv1/keepsake");
    // Busy while the server draws it.
    expect(await screen.findByRole("button", { name: /A preparar/ })).toBeDisabled();

    finish(new Response(new Blob(["%PDF-1.4"]), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=\"convite-ana-joao.pdf\"; filename*=UTF-8''convite-ana-jo%C3%A3o.pdf" },
    }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    const anchor = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(anchor.download).toBe("convite-ana-joão.pdf");
    expect(anchor.href).toBe("blob:keepsake");
    expect(await screen.findByRole("button", { name: /Exportar PDF/ })).toBeEnabled();
    click.mockRestore();
  });

  it("says so when the PDF can't be made", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    renderHero(inv({ status: "PUBLISHED" }));
    fireEvent.click(screen.getByRole("button", { name: /Exportar PDF/ }));
    expect(await screen.findByText("Não foi possível exportar o PDF. Tente novamente.")).toBeInTheDocument();
  });
});

it("a draft without guests has no filled button and no PDF to export", () => {
  const { container } = renderHero(inv());
  expect(screen.queryByRole("button", { name: /Exportar PDF/ })).not.toBeInTheDocument();
  expect(container.querySelector(".btn-primary")).toBeNull();
  expect(screen.getByRole("link", { name: "Mudar modelo" })).toHaveAttribute("href", "/templates?invId=inv1");
});
