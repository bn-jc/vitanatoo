import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";
import CoupleSettings from "./CoupleSettings";

function setup(overrides: Partial<Invitation>) {
  const updateInv = vi.fn();
  const value = {
    inv: { id: "inv1", templateId: "vitana", brideImage: "bride.jpg", groomImage: "groom.jpg", ...overrides } as Invitation,
    updateInv,
    uploading: null, uploadProgress: null, uploadFileIndex: 0, uploadTotalFiles: 0,
    handleFileSelect: vi.fn(),
  } as unknown as React.ContextType<typeof SettingsContext>;
  const { container } = render(<SettingsContext.Provider value={value}><CoupleSettings /></SettingsContext.Provider>);
  fireEvent.click(container.querySelector(".settings-section-toggle")!);
  return { updateInv };
}

describe("CoupleSettings photo positions", () => {
  it("lets each photo be moved when the shape crops it, and saves it on that photo", () => {
    const { updateInv } = setup({ photoShape: "arch", brideFocus: "35% 50%" });
    expect(screen.getByRole("slider", { name: "Posição da foto do noivo: Arco" })).toBeInTheDocument();
    const bride = screen.getByRole("slider", { name: "Posição da foto da noiva: Arco" });
    expect(bride.getAttribute("aria-valuetext")).toBe("35% da esquerda, 50% do topo");
    fireEvent.keyDown(screen.getByRole("slider", { name: "Posição da foto do noivo: Arco" }), { key: "ArrowLeft" });
    expect(updateInv).toHaveBeenCalledWith({ groomFocus: "45% 25%" });
  });

  it("doesn't offer it for a square shape, where the whole photo shows", () => {
    setup({ photoShape: "circle" });
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

describe("CoupleSettings for a wedding anniversary", () => {
  it("asks for one photo of the two together, and moves that one", () => {
    const { updateInv } = setup({ type: "anniversary", photoShape: "arch", brideImage: "", groomImage: "", heroImage: "dois.jpg" });
    expect(screen.getByText("Foto dos dois juntos", { selector: "label" })).toBeInTheDocument();
    expect(screen.queryByText(/Foto dela|Foto dele|noiv/)).toBeNull();
    fireEvent.keyDown(screen.getByRole("slider", { name: "Posição da foto dos dois: Arco" }), { key: "ArrowLeft" });
    expect(updateInv).toHaveBeenCalledWith({ brideFocus: "45% 25%" });
  });
});
