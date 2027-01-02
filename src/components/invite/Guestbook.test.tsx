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

    await screen.findByText(/Não conseguimos enviar a sua mensagem/);
  });

  it("inserts an emoji into the message content when a quick-pick emoji is clicked", async () => {
    const user = userEvent.setup();
    render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);
    await user.click(screen.getByTitle("Inserir 💍"));
    expect(document.querySelector("textarea")).toHaveValue("💍");
  });

  describe("pagination", () => {
    function makeMessages(count: number): Message[] {
      // Newest first, matching the API's own ordering.
      return Array.from({ length: count }, (_, i) =>
        makeMessage({ id: `m${i}`, author: `Convidado ${count - i}`, content: `Mensagem ${count - i}` })
      );
    }

    it("hides pagination controls when everything fits on one page", async () => {
      getMessagesMock.mockResolvedValue(makeMessages(3));
      render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);
      await waitFor(() => expect(screen.getByText("Convidado 3")).toBeInTheDocument());
      expect(screen.queryByText(/Página/)).not.toBeInTheDocument();
    });

    it("shows only the first page (5) of messages, newest first, with the rest reachable via Seguintes", async () => {
      getMessagesMock.mockResolvedValue(makeMessages(7));
      render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);
      await waitFor(() => expect(screen.getByText("Página 1 de 2")).toBeInTheDocument());

      // Newest 5 (Convidado 7 down to Convidado 3) on page 1.
      expect(screen.getByText("Convidado 7")).toBeInTheDocument();
      expect(screen.getByText("Convidado 3")).toBeInTheDocument();
      expect(screen.queryByText("Convidado 2")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Anteriores/ })).toBeDisabled();

      await userEvent.click(screen.getByRole("button", { name: /Seguintes/ }));

      await waitFor(() => expect(screen.getByText("Página 2 de 2")).toBeInTheDocument());
      expect(screen.getByText("Convidado 2")).toBeInTheDocument();
      expect(screen.getByText("Convidado 1")).toBeInTheDocument();
      expect(screen.queryByText("Convidado 3")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Seguintes/ })).toBeDisabled();
    });

    it("jumps back to page 1 so a newly submitted message is immediately visible", async () => {
      getMessagesMock.mockResolvedValue(makeMessages(7));
      addMessageMock.mockResolvedValue(makeMessage({ id: "new1", author: "Recém-chegado", content: "Parabéns!", approved: true }));
      render(<Guestbook invitationId="inv1" colors={colors} fonts={fonts} />);
      await waitFor(() => expect(screen.getByText("Página 1 de 2")).toBeInTheDocument());

      await userEvent.click(screen.getByRole("button", { name: /Seguintes/ }));
      await waitFor(() => expect(screen.getByText("Página 2 de 2")).toBeInTheDocument());

      fireEvent.change(document.querySelector('input[type="text"]')!, { target: { value: "Recém-chegado" } });
      fireEvent.change(document.querySelector("textarea")!, { target: { value: "Parabéns!" } });
      fireEvent.click(screen.getByRole("button", { name: /Enviar Mensagem/ }));

      await waitFor(() => expect(screen.getByText("Página 1 de 2")).toBeInTheDocument());
      expect(screen.getByText("Recém-chegado")).toBeInTheDocument();
    });
  });
});
