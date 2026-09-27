import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Portal from "./Portal";

describe("<Portal />", () => {
  it("renders its children into document.body, outside the parent", () => {
    const { container } = render(<div id="parent"><Portal><p>Modal</p></Portal></div>);
    const modal = screen.getByText("Modal");
    expect(modal.parentElement).toBe(document.body);
    expect(container.querySelector("#parent")?.textContent).toBe("");
  });
});
