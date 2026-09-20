import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestDrawer from "./GuestDrawer";
import type { GuestFormValues } from "@/hooks/guests/useGuestCrud";
import type { Table, SentMessage } from "@/lib/invitations";

const tables: Table[] = [{ id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table];

function baseForm(overrides: Partial<GuestFormValues> = {}): GuestFormValues {
  return { name: "", phone: "", count: 1, childrenCount: 0, tableId: "", message: "", slug: "", ...overrides };
}

function StatefulDrawer({ initial, ...rest }: Omit<React.ComponentProps<typeof GuestDrawer>, "guestForm" | "setGuestForm"> & { initial: GuestFormValues }) {
  const [guestForm, setGuestForm] = useState(initial);
  return <GuestDrawer {...rest} guestForm={guestForm} setGuestForm={setGuestForm} />;
}

describe("<GuestDrawer />", () => {
  it("renders nothing when show is false", () => {
    const { container } = render(
      <GuestDrawer show={false} guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("shows 'Novo Convidado' in create mode with no delete/history affordances", () => {
    render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Novo Convidado")).toBeInTheDocument();
    expect(screen.queryByText("Excluir Convidado")).not.toBeInTheDocument();
    expect(screen.queryByText("Histórico")).not.toBeInTheDocument();
  });

  it("shows the guest's name, delete zone, and tabs in edit mode", () => {
    render(
      <GuestDrawer
        show
        guest={{ id: "g1", name: "Ana Silva", openedCount: 3 }}
        guestForm={baseForm({ name: "Ana Silva" })}
        setGuestForm={vi.fn()}
        tables={tables}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getAllByText("Ana Silva").length).toBeGreaterThan(0);
    expect(screen.getByText("3 visualizações")).toBeInTheDocument();
    expect(screen.getByText("Excluir Convidado")).toBeInTheDocument();
    expect(screen.getByText("Histórico")).toBeInTheDocument();
  });

  it("calls onClose from the close button", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={onClose} />);
    await user.click(screen.getByLabelText("Fechar"));
    expect(onClose).toHaveBeenCalled();
  });

  it("closes when clicking the backdrop, but not when clicking inside the panel", () => {
    const onClose = vi.fn();
    render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={onClose} />);

    fireEvent.click(screen.getByText("Novo Convidado"));
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = document.querySelector(".guest-drawer-backdrop") as HTMLElement;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onSubmit when the form is submitted", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    render(<GuestDrawer show guestForm={baseForm({ name: "Ana" })} setGuestForm={vi.fn()} tables={tables} onSubmit={onSubmit} onClose={vi.fn()} />);
    document.getElementById("guest-drawer-form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(onSubmit).toHaveBeenCalled();
  });

  it("updates the name field as the user types", async () => {
    const user = userEvent.setup();
    render(<StatefulDrawer show initial={baseForm()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByPlaceholderText("Ex: Família Silva") as HTMLInputElement;
    await user.type(input, "Ana");
    expect(input.value).toBe("Ana");
  });

  it("clamps children count to the party size when count is lowered", () => {
    render(<StatefulDrawer show initial={baseForm({ count: 3, childrenCount: 2 })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const [countInput, childrenInput] = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    expect(childrenInput.value).toBe("2");
    fireEvent.change(countInput, { target: { value: "1" } });
    expect(childrenInput.value).toBe("1");
  });

  it("renders one table option per table plus 'Sem Mesa'", () => {
    render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    const select = screen.getByDisplayValue("Sem Mesa") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(["Sem Mesa", "Mesa 1"]);
  });

  it("calls onDelete from the danger zone button", async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    render(
      <GuestDrawer
        show
        guest={{ id: "g1", name: "Ana" }}
        guestForm={baseForm({ name: "Ana" })}
        setGuestForm={vi.fn()}
        tables={tables}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        onDelete={onDelete}
      />
    );
    await user.click(screen.getByText("Excluir Convidado"));
    expect(onDelete).toHaveBeenCalled();
  });

  it("switches to the Histórico tab and lists that guest's sent messages", async () => {
    const sentMessages: SentMessage[] = [
      { id: "m1", guestId: "g1", invitationId: "inv1", channel: "WHATSAPP", recipient: "841234567", message: "Olá!", status: "SENT", createdAt: new Date().toISOString() },
      { id: "m2", guestId: "g2", invitationId: "inv1", channel: "MANUAL", recipient: "841234568", message: "Outro convidado", status: "SENT", createdAt: new Date().toISOString() },
    ];
    const user = userEvent.setup();
    render(
      <GuestDrawer
        show
        guest={{ id: "g1", name: "Ana" }}
        guestForm={baseForm({ name: "Ana" })}
        setGuestForm={vi.fn()}
        tables={tables}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        sentMessages={sentMessages}
      />
    );
    await user.click(screen.getByText("Histórico"));
    expect(screen.getByText("Olá!")).toBeInTheDocument();
    expect(screen.queryByText("Outro convidado")).not.toBeInTheDocument();
  });

  it("shows an empty state on the Histórico tab when there are no messages for this guest", async () => {
    const user = userEvent.setup();
    render(
      <GuestDrawer
        show
        guest={{ id: "g1", name: "Ana" }}
        guestForm={baseForm({ name: "Ana" })}
        setGuestForm={vi.fn()}
        tables={tables}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        sentMessages={[]}
      />
    );
    await user.click(screen.getByText("Histórico"));
    expect(screen.getByText("Nenhuma mensagem enviada para este convidado.")).toBeInTheDocument();
  });

  it("disables the submit button while saving", () => {
    render(<GuestDrawer show guestForm={baseForm({ name: "Ana" })} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} saving />);
    expect(screen.getByRole("button", { name: /Adicionar Convidado/ })).toBeDisabled();
  });
});
