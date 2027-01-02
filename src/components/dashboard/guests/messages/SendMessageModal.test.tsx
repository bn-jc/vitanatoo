import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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

const INVITE = { name: "vitana_convite_casamento", preview: "Estimado(a) Ana Costa, têm a honra de o(a) convidar…", imageHeader: true };
const REMINDER = { name: "vitana_lembrete_convite", preview: "Estimado(a) Ana Costa, ainda não recebemos a sua resposta…", imageHeader: false };

function respondWith(template: object | null, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({ ok, json: async () => ({ template }) } as Response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  respondWith(INVITE);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("<SendMessageModal />", () => {
  it("shows the approved template the guest will get, with its image", async () => {
    const fetchMock = respondWith(INVITE);
    render(<SendMessageModal guest={makeGuest()} onClose={vi.fn()} onSend={vi.fn()} />);

    expect(fetchMock).toHaveBeenCalledWith("/api/guests/g1/whatsapp-preview");
    expect(await screen.findByText(/têm a honra de o\(a\) convidar/)).toBeInTheDocument();
    expect(screen.queryByText(/vitana_convite_casamento/)).not.toBeInTheDocument();
    expect(screen.getByTestId("send-invite-image-preview")).toHaveAttribute("src", "/api/guests/g1/whatsapp-preview?image=1");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("shows no image for a template without one", async () => {
    respondWith(REMINDER);
    render(<SendMessageModal guest={makeGuest()} onClose={vi.fn()} onSend={vi.fn()} />);
    expect(await screen.findByText(/ainda não recebemos a sua resposta/)).toBeInTheDocument();
    expect(screen.queryByTestId("send-invite-image-preview")).not.toBeInTheDocument();
  });

  it("sends and closes on success", async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SendMessageModal guest={makeGuest()} onClose={onClose} onSend={onSend} />);
    await screen.findByText(/têm a honra/);

    await user.click(screen.getByText("WhatsApp"));

    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ id: "g1" })));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("shows an error and stays open when the send fails", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<SendMessageModal guest={makeGuest()} onClose={onClose} onSend={vi.fn().mockResolvedValue(false)} />);
    await screen.findByText(/têm a honra/);
    await user.click(screen.getByText("WhatsApp"));
    await waitFor(() => expect(screen.getByText(/Erro ao enviar/)).toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
  });

  it("can't send to a guest no template fits (declined)", async () => {
    respondWith(null);
    render(<SendMessageModal guest={makeGuest({ status: "DECLINED" })} onClose={vi.fn()} onSend={vi.fn()} />);
    expect(await screen.findByText(/recusou o convite/)).toBeInTheDocument();
    expect(screen.getByText("WhatsApp").closest("button")).toBeDisabled();
  });

  it("says so when the message can't be prepared", async () => {
    respondWith(null, false);
    render(<SendMessageModal guest={makeGuest()} onClose={vi.fn()} onSend={vi.fn()} />);
    expect(await screen.findByText(/Não foi possível preparar a mensagem/)).toBeInTheDocument();
    expect(screen.getByText("WhatsApp").closest("button")).toBeDisabled();
  });

  it("disables the send button when the guest has no phone", async () => {
    render(<SendMessageModal guest={makeGuest({ phone: undefined })} onClose={vi.fn()} onSend={vi.fn()} />);
    await screen.findByText(/têm a honra/);
    expect(screen.getByText(/tem telemóvel configurado/i)).toBeInTheDocument();
    expect(screen.getByText("WhatsApp").closest("button")).toBeDisabled();
  });

  it("after a failed send, offers to resend and names the number it didn't reach", async () => {
    const onSend = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();
    render(<SendMessageModal guest={makeGuest({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" })} onClose={vi.fn()} onSend={onSend} />);
    expect(screen.getByText("Reenviar para Ana Costa")).toBeInTheDocument();
    expect(screen.getByText(/O último envio para/)).toHaveTextContent("84 123 4567");
    await screen.findByText(/têm a honra/);
    await user.click(screen.getByText("WhatsApp"));
    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ id: "g1" })));
  });

  it("offers to edit the guest when the last send failed or there's no number", async () => {
    const onEditGuest = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<SendMessageModal guest={makeGuest({ lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" })} onClose={vi.fn()} onSend={vi.fn()} onEditGuest={onEditGuest} />);
    await user.click(screen.getByRole("button", { name: /Editar convidado/ }));
    expect(onEditGuest).toHaveBeenCalledTimes(1);
    unmount();

    render(<SendMessageModal guest={makeGuest({ phone: undefined })} onClose={vi.fn()} onSend={vi.fn()} onEditGuest={onEditGuest} />);
    await user.click(screen.getByRole("button", { name: /Editar convidado/ }));
    expect(onEditGuest).toHaveBeenCalledTimes(2);
  });

  it("doesn't offer to edit the guest for an ordinary send", () => {
    render(<SendMessageModal guest={makeGuest()} onClose={vi.fn()} onSend={vi.fn()} onEditGuest={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Editar convidado/ })).not.toBeInTheDocument();
  });
});
