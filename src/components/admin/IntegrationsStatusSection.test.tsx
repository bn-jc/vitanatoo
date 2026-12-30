import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import IntegrationsStatusSection from "./IntegrationsStatusSection";

vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));
const answer = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
afterEach(() => vi.unstubAllGlobals());

describe("<IntegrationsStatusSection />", () => {
  it("says when it can't check, then shows each service and what went wrong", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(answer({}, 500))
      .mockResolvedValueOnce(answer({ whatsapp: { state: "connected" }, storage: { state: "not_configured" }, email: { state: "error", detail: "auth failed" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<IntegrationsStatusSection />);
    expect(await screen.findByText(/Não foi possível verificar/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Verificar de novo" }));
    expect(await screen.findByText("Conectado")).toBeInTheDocument();
    expect(screen.getByText("Não configurado")).toBeInTheDocument();
    expect(screen.getByText("Erro: auth failed")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/admin/integrations", expect.anything());
  });
});
