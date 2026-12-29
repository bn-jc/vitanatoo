import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";
import GallerySettings from "./GallerySettings";

function setup(galleryImages: Invitation["galleryImages"]) {
  const updateInv = vi.fn();
  const value = {
    inv: { id: "inv1", showGallery: true, galleryImages } as Invitation,
    updateInv,
    uploading: null, uploadProgress: null, uploadFileIndex: 0, uploadTotalFiles: 0,
    handleFileSelect: vi.fn(), removeGalleryImage: vi.fn(), updateGalleryCaption: vi.fn(),
  } as unknown as React.ContextType<typeof SettingsContext>;
  const { container } = render(<SettingsContext.Provider value={value}><GallerySettings /></SettingsContext.Provider>);
  // Sections start collapsed; open this one as the couple would.
  fireEvent.click(container.querySelector(".settings-section-toggle")!);
  return { updateInv };
}

describe("GallerySettings photo position", () => {
  it("lets a photo be moved and saves its point on that photo only", () => {
    const { updateInv } = setup([{ url: "a.jpg", caption: "Primeira" }, { url: "b.jpg" }]);
    fireEvent.click(screen.getByRole("button", { name: "Ajustar a posição da foto 2" }));
    const slider = screen.getByRole("slider", { name: "Posição da foto 2: Grelha" });
    fireEvent.keyDown(slider, { key: "ArrowUp" });
    expect(updateInv).toHaveBeenCalledWith({ galleryImages: [{ url: "a.jpg", caption: "Primeira" }, { url: "b.jpg", focus: "50% 20%" }] });
  });

  it("crops the photo's tile at its point", () => {
    setup([{ url: "a.jpg", focus: "30% 10%" }]);
    expect(screen.getByAltText("Foto da galeria").style.objectPosition).toBe("30% 10%");
  });
});

describe("GallerySettings resolution", () => {
  it("marks the gallery photos too small to look sharp", () => {
    setup([{ url: "small.jpg" }, { url: "big.jpg" }]);
    const [small, big] = screen.getAllByAltText("Foto da galeria");
    for (const [img, w] of [[small, 600], [big, 1600]] as const) {
      Object.defineProperty(img, "naturalWidth", { value: w, configurable: true });
      Object.defineProperty(img, "naturalHeight", { value: w, configurable: true });
      fireEvent.load(img);
    }
    expect(screen.getAllByTestId("low-res-badge")).toHaveLength(1);
    expect(small.parentElement).toContainElement(screen.getByTestId("low-res-badge"));
  });
});
