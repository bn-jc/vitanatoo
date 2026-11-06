import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useDialogA11y } from "./useDialogA11y";

function Dialog({ open, onClose, label, children }: { open: boolean; onClose?: () => void; label: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogA11y(ref, open, onClose);
  if (!open) return null;
  return (
    <div ref={ref} role="dialog" aria-label={label} tabIndex={-1}>
      <button type="button">{label} first</button>
      {children}
      <button type="button">{label} last</button>
    </div>
  );
}

function Opener({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Abrir</button>
      <Dialog open={open} label="Janela" onClose={() => { onClose?.(); setOpen(false); }} />
    </>
  );
}

describe("useDialogA11y", () => {
  it("moves focus in, and back to the opener once Escape closes it", async () => {
    const user = userEvent.setup();
    render(<Opener />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    expect(screen.getByRole("dialog")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("keeps Tab inside the dialog, both ways", async () => {
    const user = userEvent.setup();
    render(<Dialog open label="Janela" />);
    screen.getByRole("button", { name: "Janela last" }).focus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Janela first" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Janela last" })).toHaveFocus();
  });

  it("closes only the innermost dialog on Escape", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    // Opened one after the other, as a confirmation over the guest drawer is.
    const { rerender } = render(<Dialog open label="Fora" onClose={outer}><Dialog open={false} label="Dentro" onClose={inner} /></Dialog>);
    rerender(<Dialog open label="Fora" onClose={outer}><Dialog open label="Dentro" onClose={inner} /></Dialog>);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it("stays open while closing isn't allowed, or when an inner field handled Escape", () => {
    const { rerender } = render(<Dialog open label="Janela" />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    const onClose = vi.fn();
    rerender(<Dialog open label="Janela" onClose={onClose} />);
    const button = screen.getByRole("button", { name: "Janela first" });
    button.addEventListener("keydown", (e) => e.preventDefault());
    fireEvent.keyDown(button, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("useDialogA11y and the browser's back", () => {
  // The history entry is added on the next tick (see the hook).
  const tick = () => act(() => new Promise((r) => setTimeout(r, 0)));

  it("adds a history entry while open, and back closes it", async () => {
    const onClose = vi.fn();
    render(<Dialog open label="Janela" onClose={onClose} />);
    await tick();
    expect(window.history.state?.__dashboardDialog).toBeTruthy();
    // Back: the browser leaves the dialog's entry, then fires popstate.
    window.history.replaceState({}, "");
    fireEvent.popState(window);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closing it another way (X, Escape) steps back over its entry", async () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { rerender } = render(<Dialog open label="Janela" onClose={vi.fn()} />);
    await tick();
    rerender(<Dialog open={false} label="Janela" onClose={vi.fn()} />);
    expect(back).toHaveBeenCalledTimes(1);
    back.mockRestore();
  });

  it("adds no entry while it can't be closed", async () => {
    window.history.replaceState({}, "");
    render(<Dialog open label="Janela" />);
    await tick();
    expect(window.history.state?.__dashboardDialog).toBeUndefined();
  });
});

describe("stacked dialogs and the browser's back", () => {
  const tick = () => act(() => new Promise((r) => setTimeout(r, 0)));

  it("back closes only the top dialog, then the one under it", async () => {
    const outer = vi.fn();
    const inner = vi.fn();
    // Opened one after the other, as a confirmation over the guest drawer is.
    const { rerender } = render(<Dialog open label="Fora" onClose={outer}><Dialog open={false} label="Dentro" onClose={inner} /></Dialog>);
    await tick();
    rerender(<Dialog open label="Fora" onClose={outer}><Dialog open label="Dentro" onClose={inner} /></Dialog>);
    await tick();
    const popped = () => new Promise((r) => window.addEventListener("popstate", r, { once: true }));
    let wait = popped();
    window.history.back();
    await act(() => wait);
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
    rerender(<Dialog open label="Fora" onClose={outer}><Dialog open={false} label="Dentro" onClose={inner} /></Dialog>);
    wait = popped();
    window.history.back();
    await act(() => wait);
    expect(outer).toHaveBeenCalledTimes(1);
  });
});
