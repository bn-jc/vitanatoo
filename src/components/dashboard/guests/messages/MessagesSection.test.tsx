import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, Guest } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/GuestContext", () => ({ useGuestContext: vi.fn() }));
vi.mock("@/components/ui/Toast", () => ({ useToast: vi.fn() }));
vi.mock("@/lib/exportMassSendingCsv", () => ({ exportMassSendingCsv: vi.fn() }));
vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, logSentMessage: vi.fn() };
});

import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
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
let toastInfo: ReturnType<typeof vi.fn>;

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
  toastInfo = vi.fn();
  useToastMock.mockReturnValue({ success: toastSuccess, error: toastError, info: toastInfo, toast: vi.fn() });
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

  it("leaves guests the automatic reminder just reached out of a bulk send", async () => {
    const remindedAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const nudged: Partial<Guest> = { status: "PENDING", lastMessageStatus: "SENT", lastMessageChannel: "WHATSAPP", lastMessageAt: remindedAt };
    mockContext({
      guests: [
        makeGuest({ id: "1", name: "Ana", ...nudged, rsvpReminderNotifiedAt: remindedAt }),
        makeGuest({ id: "2", name: "Bruno", ...nudged }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText("⏰ Lembretes"));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]); // select all
    await user.click(screen.getByText(/Enviar por WhatsApp \(2\)/));

    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledTimes(1));
    expect(logSentMessageMock).toHaveBeenCalledWith("2", "WHATSAPP", expect.any(String));
    expect(toastInfo).toHaveBeenCalledWith("1 convidado ficou de fora: já recebeu a mensagem automática.");
  });

  it("starts no bulk send when every selected guest was already thanked automatically", async () => {
    mockContext({
      guests: [makeGuest({ id: "1", name: "Ana", status: "CONFIRMED", thankYouNotifiedAt: "2026-06-21T10:00:00Z" })],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText(/Confirmados/));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[1]);
    await user.click(screen.getByText(/Enviar por WhatsApp \(1\)/));

    expect(toastInfo).toHaveBeenCalledWith("1 convidado ficou de fora: já recebeu a mensagem automática.");
    expect(logSentMessageMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/A enviar mensagens|Envio concluído/)).not.toBeInTheDocument();
  });

  it("paginates the guest list in pages of 10 and navigates between pages", async () => {
    const guests = Array.from({ length: 25 }, (_, i) =>
      makeGuest({ id: `g${i}`, name: `Guest ${String(i).padStart(2, "0")}`, status: "PENDING" })
    );
    mockContext({ guests });
    const user = userEvent.setup();
    render(<MessagesSection />);

    const table = () => screen.getByRole("table");
    expect(within(table()).getAllByRole("row")).toHaveLength(11); // header + 10 rows
    expect(within(table()).getByText("Guest 00")).toBeInTheDocument();
    expect(within(table()).queryByText("Guest 10")).not.toBeInTheDocument();
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();

    await user.click(screen.getByText("Seguintes ›"));
    expect(within(table()).getByText("Guest 10")).toBeInTheDocument();
    expect(within(table()).queryByText("Guest 00")).not.toBeInTheDocument();
    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();

    await user.click(screen.getByText("‹ Anteriores"));
    expect(within(table()).getByText("Guest 00")).toBeInTheDocument();
    expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
  });

  it("explains the automatic reminder on the Lembretes bucket only, and marks guests it reached", async () => {
    mockContext({
      guests: [
        makeGuest({ id: "1", name: "Ana", lastMessageStatus: "SENT", lastMessageChannel: "WHATSAPP", lastMessageAt: "2026-03-05T10:00:00Z", rsvpReminderNotifiedAt: "2026-03-05T10:00:00Z" }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();

    await user.click(screen.getByText("⏰ Lembretes"));
    expect(screen.getByRole("note")).toHaveTextContent("O lembrete automático está desativado");
    expect(within(screen.getByRole("table")).getByText("⏰ Lembrete automático · 05/03")).toBeInTheDocument();
  });

  it("explains the automatic thank-you on the Confirmados bucket, and marks guests it reached", async () => {
    mockContext({
      guests: [
        makeGuest({ id: "1", name: "Ana", status: "CONFIRMED", lastMessageStatus: "SENT", lastMessageChannel: "WHATSAPP", lastMessageAt: "2026-06-21T10:00:00Z", thankYouNotifiedAt: "2026-06-21T10:00:00Z" }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText(/Confirmados/));
    expect(screen.getByRole("note")).toHaveTextContent("O agradecimento automático pós-casamento está desativado");
    expect(within(screen.getByRole("table")).getByText("💛 Agradecimento automático · 21/06")).toBeInTheDocument();
  });

  it("resets to page 1 when the bucket filter changes", async () => {
    const guests = [
      ...Array.from({ length: 15 }, (_, i) => makeGuest({ id: `p${i}`, name: `Pending ${i}`, status: "PENDING" })),
      makeGuest({ id: "c1", name: "Confirmed One", status: "CONFIRMED" }),
    ];
    mockContext({ guests });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText("Seguintes ›"));
    expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();

    await user.click(screen.getByText("🎉 Confirmados"));
    expect(within(screen.getByRole("table")).getByText("Confirmed One")).toBeInTheDocument();
    expect(screen.queryByText(/Página \d+ de \d+/)).not.toBeInTheDocument();
  });
});
