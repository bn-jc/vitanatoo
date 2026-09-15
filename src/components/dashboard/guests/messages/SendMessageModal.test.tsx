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

    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ id: "g1" }), "WHATSAPP", "mensagem editada"));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("shows an error and stays open when the send fails", async () => {
    const onSend = vi.fn().mockResolvedValue(false);
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <SendMessageModal guest={makeGuest()} eventSlug="sabado" templates={templates} onClose={onClose} onSend={onSend} />
    );
    await user.click(screen.getByText("SMS"));
    await waitFor(() => expect(screen.getByText(/Erro ao enviar/)).toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
  });

  it("disables both send buttons when the guest has no phone", () => {
    render(
      <SendMessageModal guest={makeGuest({ phone: undefined })} eventSlug="sabado" templates={templates} onClose={vi.fn()} onSend={vi.fn()} />
    );
    expect(screen.getByText(/tem telemóvel configurado/i)).toBeInTheDocument();
    expect(screen.getByText("WhatsApp").closest("button")).toBeDisabled();
    expect(screen.getByText("SMS").closest("button")).toBeDisabled();
  });
});
