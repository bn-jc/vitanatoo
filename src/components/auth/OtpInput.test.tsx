import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import OtpInput from "./OtpInput";

function Harness({ onChange }: { onChange?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return <OtpInput value={value} onChange={v => { setValue(v); onChange?.(v); }} />;
}

const boxes = () => screen.getAllByRole("textbox") as HTMLInputElement[];

describe("OtpInput", () => {
  it("fills one digit per box and moves to the next", () => {
    render(<Harness />);
    fireEvent.change(boxes()[0], { target: { value: "4" } });
    expect(boxes()[0].value).toBe("4");
    expect(document.activeElement).toBe(boxes()[1]);
  });

  it("ignores anything but digits", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.change(boxes()[0], { target: { value: "a" } });
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("takes a pasted code, dropping spaces and extra digits", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.paste(boxes()[0], { clipboardData: { getData: () => "12 34 56 78" } });
    expect(onChange).toHaveBeenLastCalledWith("123456");
    expect(boxes().map(b => b.value).join("")).toBe("123456");
  });

  it("backspace on an empty box clears the one before and moves back", () => {
    render(<Harness />);
    fireEvent.change(boxes()[0], { target: { value: "1" } });
    fireEvent.keyDown(boxes()[1], { key: "Backspace" });
    expect(boxes()[0].value).toBe("");
    expect(document.activeElement).toBe(boxes()[0]);
  });
});

function TypedCode() {
  const [code, setCode] = useState("");
  return <><OtpInput autoFocus value={code} onChange={setCode} /><output>{code}</output></>;
}

describe("<OtpInput /> on arriving", () => {
  it("is ready to type into, one box after the other", async () => {
    render(<TypedCode />);
    expect(screen.getByLabelText("Dígito 1 de 6")).toHaveFocus();
    await userEvent.setup().keyboard("123456");
    expect(screen.getByRole("status")).toHaveTextContent("123456");
  });

  it("takes the whole code when the phone fills it into the first box", () => {
    render(<TypedCode />);
    fireEvent.change(screen.getByLabelText("Dígito 1 de 6"), { target: { value: "482913" } });
    expect(screen.getByRole("status")).toHaveTextContent("482913");
    expect(screen.getByLabelText("Dígito 6 de 6")).toHaveValue("3");
  });
});
