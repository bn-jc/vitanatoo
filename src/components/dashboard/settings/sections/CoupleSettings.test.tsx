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

describe("CoupleSettings focus points", () => {
  it("offers a focus point for each photo when the shape crops it, and saves it on that photo", () => {
    const { updateInv } = setup({ photoShape: "arch", brideFocus: "35% 50%" });
    expect(screen.getByRole("slider", { name: "Ponto de foco da foto do noivo" })).toBeInTheDocument();
    const bride = screen.getByRole("slider", { name: "Ponto de foco da foto da noiva" });
    expect(bride.getAttribute("aria-valuetext")).toBe("35% da esquerda, 50% do topo");
    fireEvent.keyDown(screen.getByRole("slider", { name: "Ponto de foco da foto do noivo" }), { key: "ArrowLeft" });
    expect(updateInv).toHaveBeenCalledWith({ groomFocus: "45% 25%" });
  });

  it("doesn't offer it for a square shape, where the whole photo shows", () => {
    setup({ photoShape: "circle" });
    expect(screen.queryByRole("slider")).toBeNull();
  });
});
