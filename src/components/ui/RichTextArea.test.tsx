import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import RichTextArea from "./RichTextArea";

const colors = { primary: "#a9784b", secondary: "#d9a566", bg: "#fff", card: "#fff", text: "#222", muted: "#777" };

function Harness({ initial, align = false, maxLength, withColours = false }: { initial: string; align?: boolean; maxLength?: number; withColours?: boolean }) {
  const [value, setValue] = useState(initial);
  return <RichTextArea aria-label="Texto" value={value} onChange={setValue} align={align} maxLength={maxLength} colors={withColours ? colors : undefined} />;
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

  it("colours the selection, swaps the colour and takes it off", () => {
    render(<Harness initial="Olá Ana" withColours />);
    const el = select(4, 7);
    fireEvent.click(screen.getByRole("button", { name: "Cor" }));
    fireEvent.click(screen.getByRole("button", { name: "Cor principal" }));
    expect(el.value).toBe("Olá [cor:principal]Ana[/cor]");
    select(19, 22);
    fireEvent.click(screen.getByRole("button", { name: "Cor" }));
    fireEvent.click(screen.getByRole("button", { name: "Cor suave" }));
    expect(el.value).toBe("Olá [cor:suave]Ana[/cor]");
    select(15, 18);
    fireEvent.click(screen.getByRole("button", { name: "Cor" }));
    fireEvent.click(screen.getByRole("button", { name: "Tirar a cor" }));
    expect(el.value).toBe("Olá Ana");
  });

  it("offers colours only with the invitation's colours", () => {
    render(<Harness initial="a" />);
    expect(screen.queryByRole("button", { name: "Cor" })).toBeNull();
  });
});
