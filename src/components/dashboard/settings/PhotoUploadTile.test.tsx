import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PhotoUploadTile from "./PhotoUploadTile";

function renderTile(imageUrl: string) {
  render(<PhotoUploadTile field="storyImage" imageUrl={imageUrl} uploading={null} uploadLabel="" height="160px" changeLabel="Alterar Foto" onFileSelect={vi.fn()} />);
  return screen.getByAltText("Alterar Foto");
}

/** jsdom doesn't load images: give the photo its size, then "load" it. */
function load(img: HTMLElement, width: number, height: number) {
  Object.defineProperty(img, "naturalWidth", { value: width, configurable: true });
  Object.defineProperty(img, "naturalHeight", { value: height, configurable: true });
  fireEvent.load(img);
}

describe("<PhotoUploadTile /> resolution", () => {
  it("asks for a sharper photo when this one is small", () => {
    load(renderTile("https://cdn/old.jpg"), 600, 600);
    expect(screen.getByTestId("low-res-badge")).toHaveTextContent("Pouca resolução");
  });

  it("says nothing for a photo big enough", () => {
    load(renderTile("https://cdn/new.jpg"), 1600, 1200);
    expect(screen.queryByTestId("low-res-badge")).not.toBeInTheDocument();
  });
});
