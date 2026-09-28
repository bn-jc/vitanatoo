import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GalleryLightbox from "./GalleryLightbox";

const images = [{ url: "a.jpg" }, { url: "b.jpg", caption: "Our first dance" }, { url: "c.jpg" }];

describe("<GalleryLightbox />", () => {
  it("renders nothing when no image is selected", () => {
    const { container } = render(<GalleryLightbox selectedImg={null} setSelectedImg={vi.fn()} galleryImages={images} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when there are no images", () => {
    const { container } = render(<GalleryLightbox selectedImg={0} setSelectedImg={vi.fn()} galleryImages={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the selected image, its caption, and a position counter", () => {
    render(<GalleryLightbox selectedImg={1} setSelectedImg={vi.fn()} galleryImages={images} />);
    expect(screen.getByAltText("Our first dance")).toHaveAttribute("src", "b.jpg");
    expect(screen.getByText("Our first dance")).toBeInTheDocument();
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  it("omits the caption line when the image has none", () => {
    render(<GalleryLightbox selectedImg={0} setSelectedImg={vi.fn()} galleryImages={images} />);
    expect(screen.getByAltText("")).toHaveAttribute("src", "a.jpg");
  });

  it("closes when clicking the backdrop or the close button", async () => {
    const setSelectedImg = vi.fn();
    const user = userEvent.setup();
    const { container } = render(<GalleryLightbox selectedImg={0} setSelectedImg={setSelectedImg} galleryImages={images} />);

    fireEvent.click(container.firstChild as HTMLElement);
    expect(setSelectedImg).toHaveBeenCalledWith(null);

    setSelectedImg.mockClear();
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    expect(setSelectedImg).toHaveBeenCalledWith(null);
  });

  it("does not close when clicking the image itself", () => {
    const setSelectedImg = vi.fn();
    render(<GalleryLightbox selectedImg={0} setSelectedImg={setSelectedImg} galleryImages={images} />);
    fireEvent.click(screen.getByAltText(""));
    expect(setSelectedImg).not.toHaveBeenCalled();
  });

  it("computes next/prev indices correctly, including wraparound", () => {
    const setSelectedImg = vi.fn();
    render(<GalleryLightbox selectedImg={2} setSelectedImg={setSelectedImg} galleryImages={images} />);
    fireEvent.click(screen.getByRole("button", { name: "Foto seguinte" })); // from last index -> wraps to 0
    const nextUpdater = setSelectedImg.mock.calls[0][0] as (prev: number | null) => number;
    expect(nextUpdater(2)).toBe(0);

    fireEvent.click(screen.getByRole("button", { name: "Foto anterior" })); // from index 2 -> 1
    const prevUpdater = setSelectedImg.mock.calls[1][0] as (prev: number | null) => number;
    expect(prevUpdater(2)).toBe(1);
    expect(prevUpdater(0)).toBe(2); // wraps backward from 0 to last
  });

  it("keeps the arrows above the photo, which covers them on a phone otherwise", () => {
    render(<GalleryLightbox selectedImg={0} setSelectedImg={vi.fn()} galleryImages={images} />);
    // jsdom can't hit-test, so check the stacking order the fix relies on:
    // the arrows' layer is stacked, and the photo's (later in the DOM) isn't.
    const arrows = screen.getByRole("button", { name: "Foto seguinte" }).parentElement!;
    const photo = screen.getByAltText("").parentElement!;
    expect(Number(arrows.style.zIndex)).toBeGreaterThan(0);
    expect(photo.style.zIndex).toBe("");
  });
});
