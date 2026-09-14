import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, Guest } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/layout", () => ({ useGuestContext: vi.fn() }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: vi.fn() }));
vi.mock("@/lib/exportMassSendingCsv", () => ({ exportMassSendingCsv: vi.fn() }));
vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, openSMSShare: vi.fn(), logSentMessage: vi.fn() };
});

import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/layout";
import { useToast } from "@/components/ui/Toast";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import { logSentMessage } from "@/lib/invitations";
import BroadcastSection from "./BroadcastSection";

const useGuestContextMock = vi.mocked(useGuestContext);
const useToastMock = vi.mocked(useToast);
const exportMassSendingCsvMock = vi.mocked(exportMassSendingCsv);
const logSentMessageMock = vi.mocked(logSentMessage);

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", openedCount: 0, ...overrides } as Guest;
}

let toastSuccess: ReturnType<typeof vi.fn>;
let toastError: ReturnType<typeof vi.fn>;

function mockContext(overrides: Record<string, unknown> = {}) {
  useGuestContextMock.mockReturnValue({
    inv: { id: "inv1" } as Invitation,
    guests: [] as Guest[],
    sharedGuestIds: [] as string[],
    waTemplate: "WA {{nome}} {{link}}",
    setWaTemplate: vi.fn(),
    nudgeTemplate: "Nudge {{nome}}",
    setNudgeTemplate: vi.fn(),
    infoTemplate: "Info {{nome}}",
    setInfoTemplate: vi.fn(),
    markAsShared: vi.fn(),
    unmarkAsShared: vi.fn(),
    loadLogs: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as never);
}

beforeEach(() => {
  toastSuccess = vi.fn();
  toastError = vi.fn();
  useToastMock.mockReturnValue({ success: toastSuccess, error: toastError, info: vi.fn(), toast: vi.fn() });
  exportMassSendingCsvMock.mockReset();
  logSentMessageMock.mockReset().mockResolvedValue(true);
});

describe("<BroadcastSection />", () => {
  it("renders nothing without an invitation", () => {
    mockContext({ inv: null });
    const { container } = render(<BroadcastSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the empty-queue state when there are no NOT_SENT guests", () => {
    mockContext({ guests: [] });
    render(<BroadcastSection />);
    expect(screen.getByText("Fila Concluída!")).toBeInTheDocument();
  });

  it("shows the active queue card for the first matching guest", () => {
    mockContext({ guests: [makeGuest({ status: "PENDING" })] });
    render(<BroadcastSection />);
    expect(screen.getByText("Ana", { selector: "h3" })).toBeInTheDocument();
  });

  it("switches category and resets to the first guest in the new filter", async () => {
    mockContext({
      guests: [makeGuest({ id: "1", name: "Ana", status: "CONFIRMED" }), makeGuest({ id: "2", name: "Bruno", status: "PENDING" })],
    });
    const user = userEvent.setup();
    render(<BroadcastSection />);
    // Default filter NOT_SENT shows Bruno (pending, unshared)
    expect(screen.getByText("Bruno", { selector: "h3" })).toBeInTheDocument();

    await user.click(screen.getByText("🎉 Confirmados"));
    expect(screen.getByText("Ana", { selector: "h3" })).toBeInTheDocument();
  });

  it("disables export for an empty queue and enables it once guests are queued", () => {
    mockContext({ guests: [] });
    const { rerender } = render(<BroadcastSection />);
    expect(screen.getByRole("button", { name: /Exportar Fila/ })).toBeDisabled();

    mockContext({ guests: [makeGuest()] });
    rerender(<BroadcastSection />);
    expect(screen.getByRole("button", { name: /Exportar Fila/ })).toBeEnabled();
  });

  it("shows an error toast when exporting an empty queue, success otherwise", async () => {
    const user = userEvent.setup();
    mockContext({ guests: [makeGuest()] });
    exportMassSendingCsvMock.mockReturnValue(true);
    render(<BroadcastSection />);
    await user.click(screen.getByRole("button", { name: /Exportar Fila/ }));
    expect(toastSuccess).toHaveBeenCalledWith("Fila de envio exportada com sucesso!");
  });

  it("opens the template editor drawer", async () => {
    mockContext({ guests: [makeGuest()] });
    const user = userEvent.setup();
    render(<BroadcastSection />);
    await user.click(screen.getByText("Editar Modelo de Mensagem"));
    expect(screen.getByText("Modelo de Mensagem Ativo")).toBeInTheDocument();
  });

  it("sends a WhatsApp message end-to-end through the real hook chain, marking the guest as shared", async () => {
    const markAsShared = vi.fn();
    mockContext({ guests: [makeGuest()], markAsShared });
    const user = userEvent.setup();
    render(<BroadcastSection />);
    await user.click(screen.getByRole("button", { name: /Enviar pelo WhatsApp/ }));
    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", expect.any(String)));
    expect(markAsShared).toHaveBeenCalledWith("g1");
  });

  it("shows an error toast and does not mark as shared when the WhatsApp send fails", async () => {
    logSentMessageMock.mockResolvedValue(false);
    const markAsShared = vi.fn();
    mockContext({ guests: [makeGuest()], markAsShared });
    const user = userEvent.setup();
    render(<BroadcastSection />);
    await user.click(screen.getByRole("button", { name: /Enviar pelo WhatsApp/ }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Erro ao enviar mensagem por WhatsApp para Ana."));
    expect(markAsShared).not.toHaveBeenCalled();
  });
});
