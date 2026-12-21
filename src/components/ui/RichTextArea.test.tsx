import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import RichTextArea from "./RichTextArea";

function Harness({ initial, align = false, maxLength }: { initial: string; align?: boolean; maxLength?: number }) {
  const [value, setValue] = useState(initial);
  return <RichTextArea aria-label="Texto" value={value} onChange={setValue} align={align} maxLength={maxLength} />;
}

function select(start: number, end: number) {
  const el = screen.getByLabelText("Texto") as HTMLTextAreaElement;
  el.setSelectionRange(start, end);
  return el;
}

describe("RichTextArea", () => {
  it("wraps the selection in bold and italic marks", () => {
    render(<Harness initial="Olá Ana" />);
    select(4, 7);
    fireEvent.click(screen.getByRole("button", { name: "Negrito" }));
    expect((screen.getByLabelText("Texto") as HTMLTextAreaElement).value).toBe("Olá **Ana**");
  });

  it("unwraps a selection that is already bold", () => {
    render(<Harness initial="Olá **Ana**" />);
    select(6, 9);
    fireEvent.click(screen.getByRole("button", { name: "Negrito" }));
    expect((screen.getByLabelText("Texto") as HTMLTextAreaElement).value).toBe("Olá Ana");
  });

  it("formats with Ctrl+I", () => {
    render(<Harness initial="Olá Ana" />);
    const el = select(0, 3);
    fireEvent.keyDown(el, { key: "i", ctrlKey: true });
    expect(el.value).toBe("*Olá* Ana");
  });

  it("offers alignment only when asked, marking the cursor's line", () => {
    const { unmount } = render(<Harness initial="a" />);
    expect(screen.queryByRole("button", { name: "Centralizar" })).toBeNull();
    unmount();
    render(<Harness initial={"um\ndois"} align />);
    select(4, 4);
    fireEvent.click(screen.getByRole("button", { name: "Centralizar" }));
    expect((screen.getByLabelText("Texto") as HTMLTextAreaElement).value).toBe("um\n[center] dois");
  });

  it("never pushes the text past maxLength", () => {
    const onChange = vi.fn();
    render(<RichTextArea aria-label="Texto" value="abcd" onChange={onChange} maxLength={5} />);
    select(0, 4);
    fireEvent.click(screen.getByRole("button", { name: "Negrito" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
