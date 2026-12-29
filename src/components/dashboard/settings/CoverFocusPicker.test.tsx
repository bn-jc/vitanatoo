import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CoverFocusPicker from "./CoverFocusPicker";

// jsdom has no PointerEvent, so fireEvent.pointer* would drop clientX/Y.
if (typeof window.PointerEvent === "undefined") {
  class PointerEventStub extends MouseEvent {
    pointerId: number;
    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
    }
  }
  window.PointerEvent = PointerEventStub as unknown as typeof PointerEvent;
}

function setup(focus: string | null = null) {
  const onChange = vi.fn();
  render(<CoverFocusPicker imageUrl="https://cdn.example.com/cover.jpg" focus={focus} onChange={onChange} />);
  const phone = screen.getByRole("slider", { name: "Posição da foto da capa: Telemóvel" });
  const computer = screen.getByRole("slider", { name: "Posição da foto da capa: Computador" });
  return { onChange, phone, computer, photo: (frame: HTMLElement) => frame.querySelector("img")! };
}

/** A photo of this size finishes loading in both frames. */
function load(width: number, height: number, ...photos: HTMLImageElement[]) {
  for (const img of photos) {
    Object.defineProperty(img, "naturalWidth", { value: width });
    Object.defineProperty(img, "naturalHeight", { value: height });
    fireEvent.load(img);
  }
}

describe("CoverFocusPicker", () => {
  it("moves the photo with the finger, in every frame, and saves once on release", () => {
    const { onChange, phone, computer, photo } = setup("50% 25%");
    // In the phone's 120x240 frame a 1000x1000 photo has 120px to spare sideways, none up or down.
    load(1000, 1000, photo(phone));
    fireEvent.pointerDown(phone, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(phone, { clientX: 130, clientY: 160, pointerId: 1 });
    expect(photo(phone).style.objectPosition).toBe("25% 25%");
    expect(photo(computer).style.objectPosition).toBe("25% 25%");
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(phone, { pointerId: 1 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("25% 25%");
  });

  it("stops at the photo's edge", () => {
    const { onChange, phone, photo } = setup("50% 25%");
    load(1000, 1000, photo(phone));
    fireEvent.pointerDown(phone, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(phone, { clientX: 900, clientY: 100, pointerId: 1 });
    fireEvent.pointerUp(phone, { pointerId: 1 });
    expect(onChange).toHaveBeenCalledWith("0% 25%");
  });

  it("moves with the arrow keys, from the default when none is set", () => {
    const { onChange, phone } = setup();
    fireEvent.keyDown(phone, { key: "ArrowDown" });
    expect(onChange).toHaveBeenCalledWith("50% 30%");
  });
});
