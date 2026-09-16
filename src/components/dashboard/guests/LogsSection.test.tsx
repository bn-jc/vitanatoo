import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, SentMessage } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/GuestContext", () => ({ useGuestContext: vi.fn() }));

import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import LogsSection from "./LogsSection";

const useGuestContextMock = vi.mocked(useGuestContext);

function makeLog(overrides: Partial<SentMessage> = {}): SentMessage {
  return {
    id: "m1",
    guestId: "g1",
    guest: { name: "Ana Costa", phone: "841234567" },
    invitationId: "inv1",
    channel: "WHATSAPP",
    recipient: "841234567",
    message: "Olá!",
    status: "SENT",
    createdAt: "2026-06-15T12:00:00.000Z",
    ...overrides,
  } as SentMessage;
}

function mockContext(overrides: Record<string, unknown> = {}) {
  useGuestContextMock.mockReturnValue({
    inv: { id: "inv1" } as Invitation,
    sentMessages: [],
    loadingLogs: false,
    setActiveSection: vi.fn(),
    ...overrides,
  } as never);
}

describe("<LogsSection />", () => {
  it("renders nothing without an invitation", () => {
    mockContext({ inv: null });
    const { container } = render(<LogsSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a loading state", () => {
    mockContext({ loadingLogs: true });
    render(<LogsSection />);
    expect(screen.getByText("A carregar histórico...")).toBeInTheDocument();
  });

  it("shows an empty state when there are no logs", () => {
    mockContext({ sentMessages: [] });
    render(<LogsSection />);
    expect(screen.getByText("Nenhuma mensagem enviada encontrada.")).toBeInTheDocument();
  });

  it("renders a log entry with guest name, recipient, and channel/status badges", () => {
    mockContext({ sentMessages: [makeLog()] });
    render(<LogsSection />);
    expect(screen.getByText("Ana Costa")).toBeInTheDocument();
    expect(screen.getByText(/Destinatário: 841234567/)).toBeInTheDocument();
    expect(screen.getByText("WhatsApp", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Enviado")).toBeInTheDocument();
  });

  it("shows SMS badge and 'Falhou' for a failed SMS log", () => {
    mockContext({ sentMessages: [makeLog({ channel: "SMS", status: "FAILED" })] });
    render(<LogsSection />);
    expect(screen.getByText("SMS", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Falhou")).toBeInTheDocument();
  });

  it("falls back to 'Convidado Desconhecido' when the guest relation is missing", () => {
    mockContext({ sentMessages: [makeLog({ guest: undefined })] });
    render(<LogsSection />);
    expect(screen.getByText("Convidado Desconhecido")).toBeInTheDocument();
  });

  it("filters logs by channel", async () => {
    mockContext({ sentMessages: [makeLog({ id: "1", channel: "WHATSAPP" }), makeLog({ id: "2", channel: "SMS", guest: { name: "Bruno", phone: "842222222" } })] });
    const user = userEvent.setup();
    render(<LogsSection />);
    await user.click(screen.getByRole("button", { name: "SMS" }));
    expect(screen.queryByText("Ana Costa")).not.toBeInTheDocument();
    expect(screen.getByText("Bruno")).toBeInTheDocument();
  });

  it("filters logs by search term across guest name, recipient, and message", async () => {
    mockContext({ sentMessages: [makeLog({ id: "1" }), makeLog({ id: "2", guest: { name: "Bruno", phone: "842222222" }, recipient: "842222222" })] });
    const user = userEvent.setup();
    render(<LogsSection />);
    await user.type(screen.getByPlaceholderText(/Pesquisar por convidado/), "bruno");
    expect(screen.queryByText("Ana Costa")).not.toBeInTheDocument();
    expect(screen.getByText("Bruno")).toBeInTheDocument();
  });

  it("truncates a long message and expands it on demand", async () => {
    const longMessage = "A".repeat(200);
    mockContext({ sentMessages: [makeLog({ message: longMessage })] });
    const user = userEvent.setup();
    render(<LogsSection />);
    expect(screen.getByText(/^A+\.\.\.$/)).toBeInTheDocument();
    await user.click(screen.getByText("Ver mais ▼"));
    expect(screen.getByText(longMessage)).toBeInTheDocument();
    await user.click(screen.getByText("Ver menos ▲"));
    expect(screen.getByText(/^A+\.\.\.$/)).toBeInTheDocument();
  });

  it("switches to the Messages section when 'Ver em Mensagens' is clicked", async () => {
    const setActiveSection = vi.fn();
    mockContext({ sentMessages: [makeLog()], setActiveSection });
    const user = userEvent.setup();
    render(<LogsSection />);
    await user.click(screen.getByText("Ver em Mensagens"));
    expect(setActiveSection).toHaveBeenCalledWith("broadcast");
  });

  it("paginates logs, 10 per page, with working Anteriores/Seguintes controls", async () => {
    const logs = Array.from({ length: 15 }, (_, i) =>
      makeLog({ id: `m${i}`, guest: { name: `Guest ${i}`, phone: "841234567" } })
    );
    mockContext({ sentMessages: logs });
    const user = userEvent.setup();
    render(<LogsSection />);

    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Guest 0")).toBeInTheDocument();
    expect(screen.queryByText("Guest 10")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Anteriores/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /Seguintes/ }));
    expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    expect(screen.getByText("Guest 10")).toBeInTheDocument();
    expect(screen.queryByText("Guest 0")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Seguintes/ })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /Anteriores/ }));
    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Guest 0")).toBeInTheDocument();
  });

  it("resets to page 1 when the search term changes", async () => {
    const logs = Array.from({ length: 15 }, (_, i) =>
      makeLog({ id: `m${i}`, guest: { name: `Guest ${i}`, phone: "841234567" } })
    );
    mockContext({ sentMessages: logs });
    const user = userEvent.setup();
    render(<LogsSection />);

    await user.click(screen.getByRole("button", { name: /Seguintes/ }));
    expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    expect(screen.queryByText("Guest 0")).not.toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Pesquisar por convidado/), "Guest");
    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Guest 0")).toBeInTheDocument();
  });

  it("shows a Manual badge for a manually-marked contact", () => {
    mockContext({ sentMessages: [makeLog({ channel: "MANUAL" })] });
    render(<LogsSection />);
    expect(screen.getByText("Manual", { selector: "span" })).toBeInTheDocument();
  });

  it("filters logs to only Manual entries", async () => {
    mockContext({
      sentMessages: [
        makeLog({ id: "1", channel: "WHATSAPP" }),
        makeLog({ id: "2", channel: "MANUAL", guest: { name: "Bruno", phone: "842222222" } }),
      ],
    });
    const user = userEvent.setup();
    render(<LogsSection />);
    await user.click(screen.getByRole("button", { name: "Manual" }));
    expect(screen.queryByText("Ana Costa")).not.toBeInTheDocument();
    expect(screen.getByText("Bruno")).toBeInTheDocument();
  });
});
