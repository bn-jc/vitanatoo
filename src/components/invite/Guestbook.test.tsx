import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Guestbook from "./Guestbook";
import type { InviteColors, InviteFonts, Message } from "@/lib/invitations";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, getMessages: vi.fn(), addMessage: vi.fn() };
});

import { getMessages, addMessage } from "@/lib/invitations";

const getMessagesMock = vi.mocked(getMessages);
const addMessageMock = vi.mocked(addMessage);

const colors: InviteColors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts: InviteFonts = { heading: "Serif", body: "Sans" };

function makeMessage(overrides: Partial<Message> = {}): Message {
  return { id: "m1", invitationId: "inv1", author: "Ana", content: "Parabéns!", approved: true, createdAt: new Date().toISOString(), ...overrides } as Message;
}

beforeEach(() => {
  getMessagesMock.mockReset().mockResolvedValue([]);
  addMessageMock.mockReset();
});

describe("<Guestbook />", () => {
  it("loads and shows only approved messages", async () => {
    getMessagesMock.mockResolvedValue([makeMessage({ id: "m1", author: "Ana", approved: true }), makeMessage({ id: "m2", author: "Bruno", approved: false })]);
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);
    await waitFor(() => expect(screen.getByText("Ana")).toBeInTheDocument());
    expect(screen.queryByText("Bruno")).not.toBeInTheDocument();
  });

  it("pre-fills and locks the author field when predefinedAuthor is set", async () => {
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} predefinedAuthor="Carlos" />);
    const input = await screen.findByDisplayValue("Carlos");
    expect(input).toHaveAttribute("readonly");
  });

  it("disables the form entirely when isPaid is false", async () => {
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} isPaid={false} />);
    const inputs = document.querySelectorAll("input, textarea");
    inputs.forEach((el) => expect(el).toHaveAttribute("readonly"));
  });

  it("submits a message and shows the approved-success status", async () => {
    addMessageMock.mockResolvedValue(makeMessage({ id: "new1", author: "Ana", content: "Parabéns!", approved: true }));
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);

    fireEvent.change(document.querySelector('input[type="text"]')!, { target: { value: "Ana" } });
    fireEvent.change(document.querySelector("textarea")!, { target: { value: "Parabéns!" } });
    // fireEvent.click (not userEvent) — the submit button has no real layout under
    // jsdom, and userEvent's click occasionally no-ops on such a "submit" button.
    fireEvent.click(screen.getByRole("button", { name: /Enviar Mensagem/ }));

    expect(addMessageMock).toHaveBeenCalledWith({ invitationId: "inv1", author: "Ana", content: "Parabéns!", guestId: undefined });
    await screen.findByText(/publicada com sucesso/);
  });

  it("shows a pending-approval status when the message needs moderation", async () => {
    addMessageMock.mockResolvedValue(makeMessage({ approved: false }));
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);

    fireEvent.change(document.querySelector('input[type="text"]')!, { target: { value: "Ana" } });
    fireEvent.change(document.querySelector("textarea")!, { target: { value: "Oi!" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar Mensagem/ }));

    await screen.findByText(/Aguarda aprovação/);
  });

  it("shows an error status when submission fails", async () => {
    addMessageMock.mockResolvedValue(null);
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);

    fireEvent.change(document.querySelector('input[type="text"]')!, { target: { value: "Ana" } });
    fireEvent.change(document.querySelector("textarea")!, { target: { value: "Oi!" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar Mensagem/ }));

    await screen.findByText(/Ocorreu um erro ao enviar/);
  });

  it("inserts an emoji into the message content when a quick-pick emoji is clicked", async () => {
    const user = userEvent.setup();
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);
    await user.click(screen.getByTitle("Inserir 💍"));
    expect(document.querySelector("textarea")).toHaveValue("💍");
  });
});
