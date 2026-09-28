import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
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

// The lightbox as the invitation uses it: it owns which photo is open, with
// a gallery photo to open it from (and hand focus back to).
function Gallery({ start = 0 }: { start?: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <>
      <div role="button" tabIndex={0} aria-label="Ver foto" onClick={() => setSelected(start)} />
      <GalleryLightbox selectedImg={selected} setSelectedImg={setSelected} galleryImages={images} />
    </>
  );
}

async function openGallery(start = 0) {
  const user = userEvent.setup();
  render(<Gallery start={start} />);
  const opener = screen.getByRole("button", { name: "Ver foto" });
  opener.focus();
  fireEvent.click(opener);
  return { user, opener };
}

const swipe = (from: number, to: number, dy = 0) => {
  const dialog = screen.getByRole("dialog");
  fireEvent.touchStart(dialog, { touches: [{ clientX: from, clientY: 300 }] });
  fireEvent.touchEnd(dialog, { touches: [], changedTouches: [{ clientX: to, clientY: 300 + dy }] });
};

describe("<GalleryLightbox /> on phones and keyboards", () => {
  it("is a named dialog that starts with focus on the close button", async () => {
    await openGallery();
    expect(screen.getByRole("dialog", { name: "Galeria de fotos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
  });

  it("moves between photos with a sideways swipe, both ways, wrapping around", async () => {
    await openGallery();
    swipe(300, 100); // finger moves left: next photo
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    swipe(100, 300); // finger moves right: previous photo
    swipe(100, 300);
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
  });

  it("ignores short swipes and mostly-vertical ones", async () => {
    await openGallery();
    swipe(300, 270); // 30px: too short
    swipe(300, 200, 150); // more up/down than sideways
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("moves with the arrow keys and closes with Escape, handing focus back", async () => {
    const { user, opener } = await openGallery();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(screen.getByText("3 / 3")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("keeps Tab inside the dialog while it's open", async () => {
    const { user } = await openGallery();
    await user.tab(); // close -> previous
    expect(screen.getByRole("button", { name: "Foto anterior" })).toHaveFocus();
    await user.tab(); // -> next
    await user.tab(); // wraps -> close
    expect(screen.getByRole("button", { name: "Fechar" })).toHaveFocus();
    await user.tab({ shift: true }); // wraps backwards -> next
    expect(screen.getByRole("button", { name: "Foto seguinte" })).toHaveFocus();
  });
});
