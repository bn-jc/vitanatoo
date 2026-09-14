import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestFormModal, { type GuestFormValues } from "./GuestFormModal";
import type { Table } from "@/lib/invitations";

const tables: Table[] = [{ id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table];

function baseForm(overrides: Partial<GuestFormValues> = {}): GuestFormValues {
  return { name: "", phone: "", count: 1, childrenCount: 0, tableId: "", message: "", ...overrides };
}

/** A controlled input only actually updates on-screen if its state genuinely
 * changes on each keystroke — a plain vi.fn() setGuestForm doesn't re-render
 * the form, so React immediately snaps the DOM value back to the unchanged
 * prop. Wrap with real state so typing behaves like it does in the app. */
function StatefulModal({ initial, onSetGuestForm, ...rest }: Omit<React.ComponentProps<typeof GuestFormModal>, "guestForm" | "setGuestForm"> & { initial: GuestFormValues; onSetGuestForm?: (u: React.SetStateAction<GuestFormValues>) => void }) {
  const [guestForm, setGuestForm] = useState(initial);
  return (
    <GuestFormModal
      {...rest}
      guestForm={guestForm}
      setGuestForm={(u) => {
        onSetGuestForm?.(u);
        setGuestForm(u);
      }}
    />
  );
}

describe("<GuestFormModal />", () => {
  it("renders nothing when show is false", () => {
    const { container } = render(
      <GuestFormModal show={false} guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("titles as 'Novo Convidado' for a single guest and 'Novo Grupo/Família' for a group", () => {
    const { rerender } = render(
      <GuestFormModal show guestForm={baseForm({ count: 1 })} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />
    );
    expect(screen.getByText("Novo Convidado 👤")).toBeInTheDocument();

    rerender(
      <GuestFormModal show guestForm={baseForm({ count: 2 })} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />
    );
    expect(screen.getByText("Novo Grupo/Família 👥")).toBeInTheDocument();
  });

  it("calls onClose from the close button", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<GuestFormModal show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onSubmit when the form is submitted", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(<GuestFormModal show guestForm={baseForm({ name: "Ana" })} setGuestForm={vi.fn()} tables={tables} onSubmit={onSubmit} onClose={vi.fn()} />);
    const button = screen.getByRole("button", { name: /Adicionar Convidado/ });
    button.closest("form")?.requestSubmit();
    expect(onSubmit).toHaveBeenCalled();
  });

  it("updates the name field as the user types", async () => {
    const user = userEvent.setup();
    render(<StatefulModal show initial={baseForm()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByPlaceholderText("Ex: Família Silva") as HTMLInputElement;
    await user.type(input, "Ana");
    expect(input.value).toBe("Ana");
  });

  it("defaults count to 1 if the input is cleared/non-numeric", () => {
    render(<StatefulModal show initial={baseForm({ count: 3 })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const countInput = screen.getByDisplayValue("3") as HTMLInputElement;
    fireEvent.change(countInput, { target: { value: "" } });
    expect(countInput.value).toBe("1");
  });

  it("clamps children count to the party size when count is lowered", () => {
    render(<StatefulModal show initial={baseForm({ count: 3, childrenCount: 2 })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const [countInput, childrenInput] = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    expect(childrenInput.value).toBe("2");
    fireEvent.change(countInput, { target: { value: "1" } });
    expect(childrenInput.value).toBe("1");
  });

  it("closes when clicking the backdrop, but not when clicking inside the card", () => {
    const onClose = vi.fn();
    render(<GuestFormModal show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={onClose} />);

    fireEvent.click(screen.getByText("Novo Convidado 👤")); // inside the card
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = document.querySelector(".modal-container")?.parentElement as HTMLElement;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });

  it("renders one option per table plus 'Sem Mesa'", () => {
    render(<GuestFormModal show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const select = screen.getByDisplayValue("Sem Mesa") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(["Sem Mesa", "Mesa 1"]);
  });
});
