import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestDrawer from "./GuestDrawer";
import type { GuestFormValues } from "@/hooks/guests/useGuestCrud";
import type { Table, GuestGroup, SentMessage } from "@/lib/invitations";

const tables: Table[] = [{ id: "t1", name: "Mesa 1", invitationId: "inv1", capacity: 8 } as Table];

function baseForm(overrides: Partial<GuestFormValues> = {}): GuestFormValues {
  return { name: "", phone: "", count: 1, tableId: "", groupId: "", message: "", slug: "", ...overrides };
}

function StatefulDrawer({ initial, ...rest }: Omit<React.ComponentProps<typeof GuestDrawer>, "guestForm" | "setGuestForm"> & { initial: GuestFormValues }) {
  const [guestForm, setGuestForm] = useState(initial);
  return <GuestDrawer {...rest} guestForm={guestForm} setGuestForm={setGuestForm} />;
}

const openMore = () => fireEvent.click(screen.getByRole("button", { name: /Mais opções/ }));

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
    expect(screen.queryByText("Remover convidado")).not.toBeInTheDocument();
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
    expect(screen.getByText("Remover convidado")).toBeInTheDocument();
    expect(screen.getByText("Histórico")).toBeInTheDocument();
  });

  it("offers a table only once there are tables to choose from", () => {
    const { rerender } = render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={[]} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("grupo, link, mensagem")).toBeInTheDocument();
    openMore();
    expect(screen.getByLabelText("Grupo (Opcional)")).toBeInTheDocument();
    expect(screen.queryByLabelText("Mesa (Opcional)")).not.toBeInTheDocument();
    rerender(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByLabelText("Mesa (Opcional)")).toBeInTheDocument();
  });

  it("adds a second number behind a link, and keeps the field while it's being cleared", async () => {
    render(<StatefulDrawer show initial={baseForm()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByLabelText(/Outro telemóvel/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Adicionar outro número" }));
    await userEvent.type(screen.getByLabelText(/Outro telemóvel/), "86");
    expect(screen.getByLabelText(/Outro telemóvel/)).toHaveValue("86");
  });

  it("suggests a party of two once there's a second number, without changing it itself", async () => {
    render(<StatefulDrawer show initial={baseForm({ secondPhone: "861234567" })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByLabelText("Quantas pessoas")).toHaveValue(1);
    await userEvent.click(screen.getByRole("button", { name: /Mudar para 2/ }));
    expect(screen.getByLabelText("Quantas pessoas")).toHaveValue(2);
    expect(screen.queryByRole("button", { name: /Mudar para 2/ })).not.toBeInTheDocument();
  });

  it("shows a stored second number straight away, still there once cleared", async () => {
    render(<StatefulDrawer show initial={baseForm({ secondPhone: "861234567" })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    await userEvent.clear(screen.getByLabelText(/Outro telemóvel/));
    expect(screen.getByLabelText(/Outro telemóvel/)).toHaveValue("");
  });

  it("says when the guest last opened their link", () => {
    const lastOpenedAt = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    render(
      <GuestDrawer show guest={{ id: "g1", name: "Ana Silva", openedCount: 2, lastOpenedAt }} guestForm={baseForm({ name: "Ana Silva" })}
        setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />
    );
    expect(screen.getByTestId("guest-last-opened")).toHaveTextContent("· aberto há 2 dias");
  });

  it("offers any guest's card as a photo or a PDF, noting when they haven't confirmed", () => {
    const props = { show: true, guestForm: baseForm({ name: "Ana Silva" }), setGuestForm: vi.fn(), tables, onSubmit: vi.fn(), onClose: vi.fn() };
    const { rerender } = render(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "PENDING" }} />);
    expect(screen.getByTestId("guest-drawer-card")).toBeInTheDocument();
    expect(screen.getByTestId("guest-drawer-card-unconfirmed")).toBeInTheDocument();

    rerender(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "CONFIRMED" }} />);
    expect(screen.queryByTestId("guest-drawer-card-unconfirmed")).not.toBeInTheDocument();
    const card = within(screen.getByTestId("guest-drawer-card"));
    expect(card.getByRole("link", { name: /Foto/ })).toHaveAttribute("href", "/api/guests/g1/rsvp-card?format=png");
    expect(card.getByRole("link", { name: /PDF/ })).toHaveAttribute("href", "/api/guests/g1/rsvp-card?format=pdf");
    expect(screen.getByTestId("rsvp-card-preview")).toHaveAttribute("href", "/api/guests/g1/rsvp-card?format=png&inline=1");
  });

  it("resends the reply to a guest who answered and has a phone, and only then", async () => {
    const onResendRsvpReply = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    const props = { show: true, guestForm: baseForm({ name: "Ana Silva" }), setGuestForm: vi.fn(), tables, onSubmit: vi.fn(), onClose: vi.fn(), onResendRsvpReply };
    const { rerender } = render(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "PENDING", phone: "841234567" }} />);
    expect(screen.queryByTestId("guest-drawer-resend-rsvp")).not.toBeInTheDocument();

    rerender(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "CONFIRMED", phone: null }} />);
    expect(screen.queryByTestId("guest-drawer-resend-rsvp")).not.toBeInTheDocument();

    rerender(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "DECLINED", phone: "841234567" }} />);
    expect(screen.getByTestId("guest-drawer-resend-rsvp")).toHaveTextContent("Reenviar resposta por WhatsApp");

    rerender(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "CONFIRMED", phone: "841234567" }} />);
    await user.click(screen.getByRole("button", { name: /Reenviar confirmação por WhatsApp/ }));
    expect(onResendRsvpReply).toHaveBeenCalledTimes(1);
  });

  it("offers to resend the invitation only to a guest with a phone who hasn't answered", async () => {
    const onResendInvite = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    const props = { show: true, guestForm: baseForm({ name: "Ana Silva" }), setGuestForm: vi.fn(), tables, onSubmit: vi.fn(), onClose: vi.fn(), onResendInvite };
    const sent = [{ id: "m1", guestId: "g1", invitationId: "inv1", channel: "WHATSAPP", recipient: "841234567", message: "", status: "SENT", createdAt: new Date().toISOString() }] as never;
    const { rerender } = render(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "CONFIRMED", phone: "841234567" }} />);
    expect(screen.queryByTestId("guest-drawer-resend-invite")).not.toBeInTheDocument();

    rerender(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "PENDING", phone: null }} />);
    expect(screen.queryByTestId("guest-drawer-resend-invite")).not.toBeInTheDocument();

    rerender(<GuestDrawer {...props} guest={{ id: "g1", name: "Ana Silva", status: "PENDING", phone: "841234567" }} />);
    expect(screen.getByTestId("guest-drawer-resend-invite")).toHaveTextContent("Enviar convite por WhatsApp");

    rerender(<GuestDrawer {...props} sentMessages={sent} guest={{ id: "g1", name: "Ana Silva", status: "PENDING", phone: "841234567" }} />);
    await user.click(screen.getByRole("button", { name: /Reenviar convite por WhatsApp/ }));
    expect(onResendInvite).toHaveBeenCalledTimes(1);
  });

  it("offers the guest's image invite as a photo or a PDF, with a preview", () => {
    render(<GuestDrawer show guestForm={baseForm({ name: "Ana Silva" })} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} guest={{ id: "g1", name: "Ana Silva", status: "PENDING" }} />);
    const block = within(screen.getByTestId("guest-drawer-invite-image"));
    // Nothing sends it here (the free plan), so it doesn't say it goes with the messages.
    expect(block.queryByText(/mensagens de WhatsApp/)).not.toBeInTheDocument();
    expect(block.getByRole("link", { name: /Foto/ })).toHaveAttribute("href", "/api/guests/g1/invite-image?format=png");
    expect(block.getByRole("link", { name: /PDF/ })).toHaveAttribute("href", "/api/guests/g1/invite-image?format=pdf");
    expect(screen.getByTestId("invite-image-preview")).toHaveAttribute("href", "/api/guests/g1/invite-image?format=png&inline=1");
    expect(screen.getByAltText("Convite em imagem para Ana Silva")).toBeInTheDocument();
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

  it("renders one table option per table plus 'Sem Mesa'", () => {
    render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    openMore();
    const select = screen.getByDisplayValue("Sem Mesa") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(["Sem Mesa", "Mesa 1"]);
  });

  it("lets the owner pick one of the invitation's groups, or none", async () => {
    const groups: GuestGroup[] = [
      { id: "grp1", name: "Família da Noiva", invitationId: "inv1" },
      { id: "grp2", name: "Amigos", invitationId: "inv1" },
    ];
    const user = userEvent.setup();
    render(<StatefulDrawer show initial={baseForm()} tables={tables} groups={groups} onSubmit={vi.fn()} onClose={vi.fn()} />);
    openMore();
    const select = screen.getByLabelText("Grupo (Opcional)") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(["Sem grupo", "Família da Noiva", "Amigos"]);

    await user.selectOptions(select, "grp2");
    expect(select.value).toBe("grp2");
    expect(screen.queryByText("Criar grupos")).not.toBeInTheDocument();
  });

  it("offers to create groups when the invitation has none yet", async () => {
    const onManageGroups = vi.fn();
    const user = userEvent.setup();
    render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onManageGroups={onManageGroups} onSubmit={vi.fn()} onClose={vi.fn()} />);
    openMore();
    await user.click(screen.getByText("Criar grupos"));
    expect(onManageGroups).toHaveBeenCalled();
  });

  it("sets the guest's answer, and offers their link and invitation", async () => {
    const onCopyLink = vi.fn();
    const user = userEvent.setup();
    render(
      <StatefulDrawer
        show
        guest={{ id: "g1", name: "Ana", slug: "ana-x", status: "PENDING" }}
        eventSlug="sabado"
        initial={baseForm({ name: "Ana" })}
        tables={tables}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        onCopyLink={onCopyLink}
      />
    );
    expect(screen.getByRole("radio", { name: "Pendente" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Confirmado" }));
    expect(screen.getByRole("radio", { name: "Confirmado" })).toBeChecked();
    expect(screen.getByRole("link", { name: "Ver convite" })).toHaveAttribute("href", "/sabado/ana-x");
    await user.click(screen.getByRole("button", { name: "Copiar link" }));
    expect(onCopyLink).toHaveBeenCalled();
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
    await user.click(screen.getByText("Remover convidado"));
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

  describe("adding many guests", () => {
    it("'Guardar e adicionar outro' submits with addAnother, the main button without", async () => {
      const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
      const user = userEvent.setup();
      render(<StatefulDrawer show initial={baseForm({ name: "Ana" })} tables={tables} onSubmit={onSubmit} onClose={vi.fn()} />);

      await user.click(screen.getByRole("button", { name: "Guardar e adicionar outro" }));
      expect(onSubmit).toHaveBeenLastCalledWith(expect.anything(), true);

      await user.click(screen.getByRole("button", { name: "Adicionar Convidado" }));
      expect(onSubmit).toHaveBeenLastCalledWith(expect.anything(), false);
    });

    it("only offers 'adicionar outro' when creating", () => {
      render(<GuestDrawer show guest={{ id: "g1", name: "Ana" }} guestForm={baseForm({ name: "Ana" })} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
      expect(screen.queryByRole("button", { name: "Guardar e adicionar outro" })).not.toBeInTheDocument();
    });

    it("shows a duplicate warning without blocking", () => {
      render(<GuestDrawer show guestForm={baseForm({ name: "Ana" })} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} duplicateWarning={'Já existe um convidado chamado "Ana".'} />);
      expect(screen.getByRole("status")).toHaveTextContent('Já existe um convidado chamado "Ana".');
      expect(screen.getByRole("button", { name: "Adicionar Convidado" })).toBeEnabled();
    });
  });

  describe("a short form", () => {
    it("shows only name, phone and party size until 'Mais opções' is opened", () => {
      render(<GuestDrawer show guestForm={baseForm()} setGuestForm={vi.fn()} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
      expect(screen.getByLabelText("Quantas pessoas")).toBeInTheDocument();
      expect(screen.queryByLabelText("Grupo (Opcional)")).not.toBeInTheDocument();
      expect(screen.queryByPlaceholderText("Ex: mauro-cumbe")).not.toBeInTheDocument();
      openMore();
      expect(screen.getByLabelText("Grupo (Opcional)")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Ex: mauro-cumbe")).toBeInTheDocument();
    });

    it("says what's already set behind 'Mais opções'", () => {
      const groups: GuestGroup[] = [{ id: "grp1", name: "Amigos", invitationId: "inv1" }];
      render(<GuestDrawer show guestForm={baseForm({ count: 3, groupId: "grp1", tableId: "t1" })} setGuestForm={vi.fn()} tables={tables} groups={groups} onSubmit={vi.fn()} onClose={vi.fn()} />);
      expect(screen.getByRole("button", { name: /Mais opções/ })).toHaveTextContent("Amigos · Mesa 1");
    });
  });

  it("edits the companion names as chips in one field, under Mais opções, without submitting on Enter", () => {
    const onSubmit = vi.fn();
    render(<StatefulDrawer show initial={baseForm({ name: "Ana", count: 3, companionNames: ["Rui"] })} tables={tables} onSubmit={onSubmit} onClose={vi.fn()} />);
    expect(screen.getByText(/1 acompanhante/)).toBeInTheDocument();
    openMore();
    expect(screen.getByText("Rui")).toBeInTheDocument();
    const field = screen.getByLabelText("Nome do acompanhante");
    fireEvent.change(field, { target: { value: "Sara" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Sara")).toBeInTheDocument();
    expect(screen.getByText(/2 acompanhantes/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover Rui" }));
    expect(screen.queryByText("Rui")).not.toBeInTheDocument();
  });

  it("asks for no companion names for a guest invited alone", () => {
    render(<StatefulDrawer show initial={baseForm({ name: "Ana", count: 1 })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    openMore();
    expect(screen.queryByTestId("guest-drawer-companions")).not.toBeInTheDocument();
  });

  it("has room for one companion name per other person coming", () => {
    render(<StatefulDrawer show initial={baseForm({ name: "Ana", count: 4, attendingCount: 2, companionNames: ["Rui"] })} tables={tables} onSubmit={vi.fn()} onClose={vi.fn()} />);
    openMore();
    expect(screen.getByText("Rui")).toBeInTheDocument();
    // Vêm 2: the guest and Rui, so no field left to type another name.
    expect(screen.queryByLabelText("Nome do acompanhante")).not.toBeInTheDocument();
  });
});
