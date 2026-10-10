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
  const photo = screen.getByAltText("Foto da capa");
  vi.spyOn(photo, "getBoundingClientRect").mockReturnValue({ left: 100, top: 50, width: 200, height: 400, right: 300, bottom: 450, x: 100, y: 50, toJSON: () => ({}) });
  return { onChange, slider: screen.getByRole("slider", { name: "Ponto de foco da capa" }) };
}

describe("CoverFocusPicker", () => {
  it("saves the point tapped on the photo, once, on release", () => {
    const { onChange, slider } = setup();
    fireEvent.pointerDown(slider, { clientX: 150, clientY: 150, pointerId: 1 });
    fireEvent.pointerMove(slider, { clientX: 200, clientY: 130, pointerId: 1 });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerUp(slider, { pointerId: 1 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("50% 20%");
  });

  it("moves the point with the arrow keys, from the default when none is set", () => {
    const { onChange, slider } = setup();
    fireEvent.keyDown(slider, { key: "ArrowDown" });
    expect(onChange).toHaveBeenCalledWith("50% 30%");
  });

  it("previews the crop with the chosen point and can go back to automatic", () => {
    const { onChange } = setup("30% 10%");
    const previews = screen.getByText("Telemóvel").previousElementSibling!.querySelector("img")!;
    expect(previews.style.objectPosition).toBe("30% 10%");
    fireEvent.click(screen.getByRole("button", { name: "Repor automático" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("can't reset when there's no point to reset", () => {
    setup(null);
    expect(screen.getByRole("button", { name: /Automático/ })).toBeDisabled();
  });
});
