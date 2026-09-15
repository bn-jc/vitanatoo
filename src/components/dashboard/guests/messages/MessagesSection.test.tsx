import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, Guest } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/layout", () => ({ useGuestContext: vi.fn() }));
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
import MessagesSection from "./MessagesSection";

const useGuestContextMock = vi.mocked(useGuestContext);
const useToastMock = vi.mocked(useToast);
const exportMassSendingCsvMock = vi.mocked(exportMassSendingCsv);
const logSentMessageMock = vi.mocked(logSentMessage);

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return {
    id: "g1",
    name: "Ana",
    slug: "ana",
    phone: "841234567",
    status: "PENDING",
    count: 1,
    invitationId: "inv1",
    lastMessageStatus: null,
    lastMessageChannel: null,
    ...overrides,
  } as Guest;
}

let toastSuccess: ReturnType<typeof vi.fn>;
let toastError: ReturnType<typeof vi.fn>;

function mockContext(overrides: Record<string, unknown> = {}) {
  useGuestContextMock.mockReturnValue({
    inv: { id: "inv1", slug: "sabado" } as Invitation,
    guests: [] as Guest[],
    waTemplate: "WA {{nome}} {{link}}",
    nudgeTemplate: "Nudge {{nome}}",
    infoTemplate: "Info {{nome}}",
    savingTemplates: false,
    saveTemplates: vi.fn().mockResolvedValue(true),
    refreshData: vi.fn().mockResolvedValue(undefined),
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

describe("<MessagesSection />", () => {
  it("renders nothing without an invitation", () => {
    mockContext({ inv: null });
    const { container } = render(<MessagesSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the empty state when there are no NOT_SENT guests", () => {
    mockContext({ guests: [] });
    render(<MessagesSection />);
    expect(screen.getByText("Tudo em dia")).toBeInTheDocument();
  });

  it("lists a guest matching the default NOT_SENT bucket", () => {
    mockContext({ guests: [makeGuest({ status: "PENDING" })] });
    render(<MessagesSection />);
    expect(within(screen.getByRole("table")).getByText("Ana")).toBeInTheDocument();
  });

  it("switches bucket via the category pills", async () => {
    mockContext({
      guests: [makeGuest({ id: "1", name: "Ana", status: "CONFIRMED" }), makeGuest({ id: "2", name: "Bruno", status: "PENDING" })],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);
    const table = () => screen.getByRole("table");
    expect(within(table()).getByText("Bruno")).toBeInTheDocument();
    expect(within(table()).queryByText("Ana")).not.toBeInTheDocument();

    await user.click(screen.getByText("🎉 Confirmados"));
    expect(within(table()).getByText("Ana")).toBeInTheDocument();
  });

  it("disables export when the bucket is empty, and exports with a success toast otherwise", async () => {
    const user = userEvent.setup();
    mockContext({ guests: [] });
    const { rerender } = render(<MessagesSection />);
    expect(screen.getByText(/Exportar/).closest("button")).toBeDisabled();

    mockContext({ guests: [makeGuest()] });
    exportMassSendingCsvMock.mockReturnValue(true);
    rerender(<MessagesSection />);
    await user.click(screen.getByText(/Exportar/));
    expect(toastSuccess).toHaveBeenCalledWith("Lista exportada com sucesso!");
  });

  it("opens the template manager drawer", async () => {
    mockContext({ guests: [makeGuest()] });
    const user = userEvent.setup();
    render(<MessagesSection />);
    await user.click(screen.getByText("Modelos de Mensagem"));
    expect(screen.getByText("📩 Convite Inicial")).toBeInTheDocument();
  });

  it("sends a single guest via the row action modal and refreshes data on success", async () => {
    const refreshData = vi.fn().mockResolvedValue(undefined);
    mockContext({ guests: [makeGuest()], refreshData });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(within(screen.getByRole("table")).getByText("Enviar"));
    await user.click(screen.getByText("WhatsApp"));

    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", expect.any(String)));
    await waitFor(() => expect(refreshData).toHaveBeenCalled());
    expect(toastSuccess).toHaveBeenCalledWith("Mensagem enviada para Ana!");
  });

  it("selects a guest and sends a bulk WhatsApp run through the selection toolbar", async () => {
    mockContext({ guests: [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" })] });
    const user = userEvent.setup();
    render(<MessagesSection />);

    // Select "Ana" via her row checkbox in the desktop table (index 0 is the header select-all).
    const tableCheckboxes = within(screen.getByRole("table")).getAllByRole("checkbox");
    await user.click(tableCheckboxes[1]);

    await user.click(screen.getByText(/Enviar por WhatsApp \(1\)/));
    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledWith(expect.any(String), "WHATSAPP", expect.any(String)));
    expect(screen.getByText(/A enviar mensagens|Envio concluído/)).toBeInTheDocument();
  });
});
