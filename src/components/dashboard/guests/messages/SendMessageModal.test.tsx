import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SendMessageModal from "./SendMessageModal";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: "g1",
    name: "Ana Costa",
    slug: "ana-costa",
    phone: "841234567",
    status: "PENDING",
    count: 1,
    invitationId: "inv1",
    lastMessageStatus: null,
    lastMessageChannel: null,
    ...overrides,
  } as Guest;
}

const templates = { waTemplate: "Olá *{{nome}}*, vem: {{link}}", nudgeTemplate: "N", infoTemplate: "I" };

describe("<SendMessageModal />", () => {
  it("pre-fills the message from the context-aware template, resolved with the guest's link", () => {
    render(
      <SendMessageModal guest={makeGuest()} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={vi.fn()} />
    );
    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
    expect(textarea.value).toContain("Ana Costa");
    expect(textarea.value).toContain("/sabado/ana-costa");
  });

  it("attaches the image invite when the invitation sends it by default, and can leave it out for this send", async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();
    render(<SendMessageModal guest={makeGuest()} eventSlug="sabado" templates={templates} defaultWithImage onClose={vi.fn()} onSend={onSend} />);
    const box = screen.getByRole("checkbox", { name: /Com o convite em imagem/ });
    expect(box).toBeChecked();
    expect(screen.getByTestId("send-invite-image-preview")).toHaveAttribute("src", "/api/guests/g1/invite-image?format=png&inline=1");
    await user.click(box);
    expect(screen.queryByTestId("send-invite-image-preview")).not.toBeInTheDocument();
    await user.click(screen.getByText("WhatsApp"));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ id: "g1" }), "WHATSAPP", expect.any(String), false));
  });

  it("sends the (possibly edited) message over the clicked channel and closes on success", async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <SendMessageModal guest={makeGuest()} eventSlug="sabado" templates={templates} onClose={onClose} onSend={onSend} />
    );

    const textarea = screen.getByRole("textbox");
    await user.clear(textarea);
    await user.type(textarea, "mensagem editada");

    await user.click(screen.getByText("WhatsApp"));

    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ id: "g1" }), "WHATSAPP", "mensagem editada", false));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("shows an error and stays open when the send fails", async () => {
    const onSend = vi.fn().mockResolvedValue(false);
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <SendMessageModal guest={makeGuest()} eventSlug="sabado" templates={templates} onClose={onClose} onSend={onSend} />
    );
    await user.click(screen.getByText("WhatsApp"));
    await waitFor(() => expect(screen.getByText(/Erro ao enviar/)).toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
  });

  it("disables the send button when the guest has no phone", () => {
    render(
      <SendMessageModal guest={makeGuest({ phone: undefined })} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={vi.fn()} />
    );
    expect(screen.getByText(/tem telemóvel configurado/i)).toBeInTheDocument();
    expect(screen.getByText("WhatsApp").closest("button")).toBeDisabled();
  });

  it("after a failed send, offers to resend and names the number it didn't reach", async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();
    render(<SendMessageModal guest={makeGuest({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" })} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={onSend} />);
    expect(screen.getByText("Reenviar para Ana Costa")).toBeInTheDocument();
    expect(screen.getByText(/O último envio para/)).toHaveTextContent("841234567");
    await user.click(screen.getByText("WhatsApp"));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ id: "g1" }), "WHATSAPP", expect.any(String), false));
  });

  it("offers to edit the guest when the last send failed or there's no number", async () => {
    const onEditGuest = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<SendMessageModal guest={makeGuest({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" })} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={vi.fn()} onEditGuest={onEditGuest} />);
    await user.click(screen.getByRole("button", { name: /Editar convidado/ }));
    expect(onEditGuest).toHaveBeenCalledTimes(1);
    unmount();

    render(<SendMessageModal guest={makeGuest({ phone: undefined })} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={vi.fn()} onEditGuest={onEditGuest} />);
    await user.click(screen.getByRole("button", { name: /Editar convidado/ }));
    expect(onEditGuest).toHaveBeenCalledTimes(2);
  });

  it("doesn't offer to edit the guest for an ordinary send", () => {
    render(<SendMessageModal guest={makeGuest()} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={vi.fn()} onEditGuest={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Editar convidado/ })).not.toBeInTheDocument();
  });
});
