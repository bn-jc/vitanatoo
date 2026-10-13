import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import NameChipsInput from "./NameChipsInput";

const colors = { accent: "#000", text: "#111", muted: "#999" };

function Stateful({ initial = [], max = 5, onChange }: { initial?: string[]; max?: number; onChange?: (n: string[]) => void }) {
  const [names, setNames] = useState(initial);
  return (
    <NameChipsInput
      names={names}
      max={max}
      onChange={(n) => { setNames(n); onChange?.(n); }}
      label="Nome"
      colors={colors}
    />
  );
}

const field = () => screen.getByLabelText("Nome") as HTMLInputElement;
const chips = () => screen.queryAllByRole("listitem").map((li) => li.textContent);

describe("<NameChipsInput />", () => {
  it("turns a name into a chip on Enter and clears the field", () => {
    render(<Stateful />);
    fireEvent.change(field(), { target: { value: "  Ana  " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(chips()).toEqual(["Ana"]);
    expect(field().value).toBe("");
  });

  it("splits a pasted list into one chip per name, keeping what's after the last comma in the field", () => {
    render(<Stateful />);
    fireEvent.change(field(), { target: { value: "Ana, Rui;Sara, To" } });
    expect(chips()).toEqual(["Ana", "Rui", "Sara"]);
    expect(field().value).toBe("To");
  });

  it("keeps a pasted list's names apart even when they're one per line", () => {
    render(<Stateful />);
    fireEvent.paste(field(), { clipboardData: { getData: () => "Ana\nRui\nSara\n" } });
    expect(chips()).toEqual(["Ana", "Rui", "Sara"]);
    expect(field().value).toBe("");
  });

  it("adds what was typed when the field loses focus", () => {
    render(<Stateful />);
    fireEvent.change(field(), { target: { value: "Ana" } });
    fireEvent.blur(field());
    expect(chips()).toEqual(["Ana"]);
  });

  it("never goes past max, and hides the field once full", () => {
    render(<Stateful max={2} />);
    fireEvent.change(field(), { target: { value: "Ana, Rui, Sara, " } });
    expect(chips()).toEqual(["Ana", "Rui"]);
    expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();
    expect(screen.getByText("Todos os 2 nomes indicados.")).toBeInTheDocument();
  });

  it("removes a chip with its ×", () => {
    render(<Stateful initial={["Ana", "Rui"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Remover Ana" }));
    expect(chips()).toEqual(["Rui"]);
  });

  it("puts a tapped chip back in the field to fix it", () => {
    render(<Stateful initial={["Ana", "Rui"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Ana" }));
    expect(chips()).toEqual(["Rui"]);
    expect(field().value).toBe("Ana");
  });

  it("Backspace in an empty field takes the last name back to edit", () => {
    render(<Stateful initial={["Ana", "Rui"]} />);
    fireEvent.keyDown(field(), { key: "Backspace" });
    expect(chips()).toEqual(["Ana"]);
    expect(field().value).toBe("Rui");
  });

  it("doesn't call onChange for a blank entry", () => {
    const onChange = vi.fn();
    render(<Stateful onChange={onChange} />);
    fireEvent.change(field(), { target: { value: "   " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
  });
});
