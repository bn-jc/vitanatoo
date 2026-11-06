import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CountInput from "./CountInput";

function Harness({ initial = 1, onValue = vi.fn() }: { initial?: number; onValue?: (n: number) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <CountInput aria-label="Quantas pessoas" value={value} onChange={(n) => { setValue(n); onValue(n); }} />
      <output>{value}</output>
    </>
  );
}

describe("<CountInput />", () => {
  it("lets the 1 be deleted and a 2 typed (not 12)", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole("spinbutton", { name: "Quantas pessoas" });
    await user.clear(input);
    expect(input).toHaveValue(null);
    await user.type(input, "2");
    expect(input).toHaveValue(2);
    expect(screen.getByRole("status")).toHaveTextContent("2");
  });

  it("left empty, goes back to the last number on blur", async () => {
    const user = userEvent.setup();
    render(<Harness initial={3} />);
    const input = screen.getByRole("spinbutton");
    await user.clear(input);
    await user.tab();
    expect(input).toHaveValue(3);
    expect(screen.getByRole("status")).toHaveTextContent("3");
  });

  it("never passes up a number below the minimum", async () => {
    const onValue = vi.fn();
    const user = userEvent.setup();
    render(<Harness initial={4} onValue={onValue} />);
    const input = screen.getByRole("spinbutton");
    await user.clear(input);
    await user.type(input, "0");
    expect(onValue).not.toHaveBeenCalledWith(0);
    await user.tab();
    expect(input).toHaveValue(1);
  });
});
