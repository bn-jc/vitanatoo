import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@/lib/invitations", () => ({ getQueuedRsvpReplies: vi.fn(), sendQueuedRsvpReplies: vi.fn() }));

import { getQueuedRsvpReplies, sendQueuedRsvpReplies, type QueuedRsvpReply } from "@/lib/invitations";
import RsvpReplyQueueNotice from "./RsvpReplyQueueNotice";

const reply = (guestName: string): QueuedRsvpReply => ({ id: guestName, guestId: guestName, guestName, status: "CONFIRMED", createdAt: "2026-06-01T10:00:00Z" });
const getMock = vi.mocked(getQueuedRsvpReplies);
const sendMock = vi.mocked(sendQueuedRsvpReplies);

beforeEach(() => {
  getMock.mockReset().mockResolvedValue([]);
  sendMock.mockReset().mockResolvedValue(true);
});

describe("<RsvpReplyQueueNotice />", () => {
  it("shows nothing when no reply is waiting", async () => {
    const { container } = render(<RsvpReplyQueueNotice invitationId="inv1" whatsAppState="error" />);
    await vi.waitFor(() => expect(getMock).toHaveBeenCalledWith("inv1"));
    expect(container).toBeEmptyDOMElement();
  });

  it("names who's waiting and says they go once WhatsApp is back, with no button while it's down", async () => {
    getMock.mockResolvedValue([reply("Rui"), reply("Sara")]);
    render(<RsvpReplyQueueNotice invitationId="inv1" whatsAppState="error" />);
    expect(await screen.findByRole("note")).toHaveTextContent("2 respostas a quem respondeu ao convite estão à espera do WhatsApp (Rui e Sara)");
    expect(screen.getByRole("note")).toHaveTextContent("quando o WhatsApp voltar a estar ligado");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shortens a long list of names", async () => {
    getMock.mockResolvedValue(["Ana", "Rui", "Sara", "Tó", "Zé"].map(reply));
    render(<RsvpReplyQueueNotice invitationId="inv1" whatsAppState="error" />);
    expect(await screen.findByRole("note")).toHaveTextContent("(Ana, Rui, Sara e mais 2)");
  });

  it("sends them now once WhatsApp is connected", async () => {
    getMock.mockResolvedValue([reply("Rui")]);
    const user = userEvent.setup();
    render(<RsvpReplyQueueNotice invitationId="inv1" whatsAppState="connected" />);
    await user.click(await screen.findByRole("button", { name: /Enviar agora/ }));
    expect(sendMock).toHaveBeenCalledWith("inv1");
    expect(screen.getByRole("note")).toHaveTextContent("A enviar, com pausas");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
