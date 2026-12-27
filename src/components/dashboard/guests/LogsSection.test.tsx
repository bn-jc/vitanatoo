import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Guest, Invitation, SentMessage } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/GuestContext", () => ({ useGuestContext: vi.fn() }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), toast: vi.fn() }) }));
vi.mock("@/hooks/guests/useSendMessage", () => ({ useSendMessage: () => ({ sendOne: vi.fn().mockResolvedValue(true) }) }));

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
    message: "Olá Ana!",
    status: "SENT",
    createdAt: new Date().toISOString(),
    ...overrides,
  } as SentMessage;
}

const ana = { id: "g1", name: "Ana Costa", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", slug: "ana" } as Guest;

let setActiveSection: ReturnType<typeof vi.fn>;
function mockContext(overrides: Record<string, unknown> = {}) {
  setActiveSection = vi.fn();
  useGuestContextMock.mockReturnValue({
    inv: { id: "inv1", slug: "sabado", status: "PUBLISHED" } as Invitation,
    togglePublish: vi.fn(),
    guests: [ana],
    sentMessages: [],
    loadingLogs: false,
    setActiveSection,
    refreshData: vi.fn(),
    loadLogs: vi.fn(),
    ...overrides,
  } as never);
}

beforeEach(() => mockContext());

describe("<LogsSection />", () => {
  it("renders nothing without an invitation", () => {
    mockContext({ inv: null });
    const { container } = render(<LogsSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a loading state the first time", () => {
    mockContext({ loadingLogs: true });
    render(<LogsSection />);
    expect(screen.getByText("A carregar histórico...")).toBeInTheDocument();
  });

  it("explains an empty history and leads to sending invites", async () => {
    const user = userEvent.setup();
    render(<LogsSection />);
    expect(screen.getByText("Ainda não enviou mensagens")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Enviar convites" }));
    expect(setActiveSection).toHaveBeenCalledWith("broadcast");
  });

  it("groups messages by day and says in plain words what happened", () => {
    const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    mockContext({
      sentMessages: [
        makeLog({ id: "1" }),
        makeLog({ id: "2", channel: "MANUAL", guest: { name: "Bruno", phone: null }, guestId: "g2", createdAt: yesterday }),
      ],
    });
    render(<LogsSection />);
    const today = screen.getByRole("region", { name: "Hoje" });
    expect(within(today).getByText("Ana Costa")).toBeInTheDocument();
    expect(within(today).getByText("Enviada por WhatsApp")).toBeInTheDocument();
    const ontem = screen.getByRole("region", { name: "Ontem" });
    expect(within(ontem).getByText("Marcado como contactado")).toBeInTheDocument();
    expect(screen.queryByText(/ID:/)).not.toBeInTheDocument();
  });

  it("opens a message to read it in full", async () => {
    const user = userEvent.setup();
    mockContext({ sentMessages: [makeLog({ message: "Olá Ana!\nConfirme aqui." })] });
    render(<LogsSection />);
    await user.click(screen.getByRole("button", { name: /Ana Costa/ }));
    expect(screen.getByText("Para 84 123 4567")).toBeInTheDocument();
  });

  it("filters to failures and offers to retry them", async () => {
    const user = userEvent.setup();
    mockContext({ sentMessages: [makeLog({ id: "ok", guestId: "g2", guest: { name: "Bruno", phone: null } }), makeLog({ id: "bad", status: "FAILED" })] });
    render(<LogsSection />);
    expect(screen.getByText("1 por reenviar")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Falharam/ }));
    expect(screen.queryByText("Bruno")).not.toBeInTheDocument();
    expect(screen.getByText("Falhou — não chegou ao convidado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar de novo para Ana Costa" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("doesn't ask to retry a failure that was resent successfully later", () => {
    const earlier = new Date(Date.now() - 3600 * 1000).toISOString();
    mockContext({ sentMessages: [makeLog({ id: "bad", status: "FAILED", createdAt: earlier }), makeLog({ id: "ok" })] });
    render(<LogsSection />);
    expect(screen.getByText("Falhou — enviada depois com sucesso")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tentar de novo/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/por reenviar/)).not.toBeInTheDocument();
  });

  it("shows a message to two numbers once, with what happened at each", async () => {
    const user = userEvent.setup();
    const createdAt = new Date().toISOString();
    mockContext({ sentMessages: [makeLog({ id: "1", status: "FAILED", createdAt }), makeLog({ id: "2", recipient: "861234567", createdAt })] });
    render(<LogsSection />);
    expect(screen.getAllByText("Ana Costa")).toHaveLength(1);
    expect(screen.queryByText(/por reenviar/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Chegou a 1 de 2 números/ }));
    expect(screen.getByText("84 123 4567: não chegou")).toBeInTheDocument();
    expect(screen.getByText("86 123 4567: enviada")).toBeInTheDocument();
  });

  it("asks once to retry a message that reached neither number", () => {
    const createdAt = new Date().toISOString();
    mockContext({ sentMessages: [makeLog({ id: "1", status: "FAILED", createdAt }), makeLog({ id: "2", recipient: "861234567", status: "FAILED", createdAt })] });
    render(<LogsSection />);
    expect(screen.getByText("1 por reenviar")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Tentar de novo/ })).toHaveLength(1);
  });

  it("searches by guest or text, ignoring accents", async () => {
    const user = userEvent.setup();
    mockContext({ sentMessages: [makeLog({ id: "1" }), makeLog({ id: "2", guestId: "g2", guest: { name: "João", phone: null }, message: "Lembrete" })] });
    render(<LogsSection />);
    await user.type(screen.getByPlaceholderText("Procurar por convidado ou texto..."), "joao");
    expect(screen.getByText("João")).toBeInTheDocument();
    expect(screen.queryByText("Ana Costa")).not.toBeInTheDocument();
  });

  it("shows 30 at a time, then older ones on request", async () => {
    const user = userEvent.setup();
    mockContext({ sentMessages: Array.from({ length: 35 }, (_, i) => makeLog({ id: String(i), createdAt: new Date(Date.now() - i * 60000).toISOString() })) });
    render(<LogsSection />);
    expect(screen.getAllByText("Ana Costa")).toHaveLength(30);
    await user.click(screen.getByRole("button", { name: "Mostrar mensagens mais antigas" }));
    expect(screen.getAllByText("Ana Costa")).toHaveLength(35);
  });
});
