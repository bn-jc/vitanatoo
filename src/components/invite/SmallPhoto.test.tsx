import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SmallPhoto from "./SmallPhoto";
import { InstanceProvider } from "@/lib/InstanceContext";

const BASE = "https://pub-abc.r2.dev";
const PHOTO = `${BASE}/users/u1/abc.jpg`;

function renderPhoto(src: string, sizes?: string, photoBase: string | null = BASE) {
  render(
    <InstanceProvider value={{ mode: "couple", sales: { whatsapp: null, email: null }, photoBase, whatsAppTemplates: false }}>
      <SmallPhoto src={src} sizes={sizes} alt="foto" />
    </InstanceProvider>
  );
  return screen.getByAltText("foto") as HTMLImageElement;
}

describe("<SmallPhoto />", () => {
  it("loads the small copy of this instance's photos", () => {
    expect(renderPhoto(PHOTO).getAttribute("src")).toBe(`${BASE}/users/u1/abc.w800.webp`);
  });

  it("lets the browser choose by size when the photo is sometimes drawn large", () => {
    const img = renderPhoto(PHOTO, "(max-width: 768px) 100vw, 352px");
    expect(img.getAttribute("src")).toBe(PHOTO);
    expect(img.getAttribute("srcset")).toBe(`${BASE}/users/u1/abc.w800.webp 800w, ${PHOTO} 1600w`);
    expect(img.getAttribute("sizes")).toBe("(max-width: 768px) 100vw, 352px");
  });

  it("falls back to the full photo when the small copy is missing", () => {
    const img = renderPhoto(PHOTO);
    fireEvent.error(img);
    expect(img.getAttribute("src")).toBe(PHOTO);
  });

  it("loads photos from elsewhere (demos) as they are", () => {
    expect(renderPhoto("https://images.unsplash.com/photo-1.jpg").getAttribute("src")).toBe("https://images.unsplash.com/photo-1.jpg");
  });

  it("loads the photo as it is when the instance has no storage", () => {
    expect(renderPhoto(PHOTO, undefined, null).getAttribute("src")).toBe(PHOTO);
  });
});
