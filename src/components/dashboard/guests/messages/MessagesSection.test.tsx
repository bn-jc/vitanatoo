import { describe, it, expect, beforeEach, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Invitation, Guest } from "@/lib/invitations";

vi.mock("@/app/dashboard/[id]/guests/(tabs)/GuestContext", () => ({ useGuestContext: vi.fn() }));
const navigation = vi.hoisted(() => ({ search: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(navigation.search) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: vi.fn() }));
vi.mock("@/lib/exportMassSendingCsv", () => ({ exportMassSendingCsv: vi.fn() }));
vi.mock("@/hooks/guests/useWhatsAppStatus", () => ({ useWhatsAppStatus: vi.fn(() => "connected") }));
vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, logSentMessage: vi.fn(), resendInvitation: vi.fn(), sendThankYouMessage: vi.fn() };
});

import { useGuestContext } from "@/app/dashboard/[id]/guests/(tabs)/GuestContext";
import { useToast } from "@/components/ui/Toast";
import { exportMassSendingCsv } from "@/lib/exportMassSendingCsv";
import { logSentMessage, resendInvitation, sendThankYouMessage } from "@/lib/invitations";
import { InstanceProvider } from "@/lib/InstanceContext";
import MessagesSection from "./MessagesSection";
import { useWhatsAppStatus } from "@/hooks/guests/useWhatsAppStatus";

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
    inv: { id: "inv1", slug: "sabado", status: "PUBLISHED" } as Invitation,
    togglePublish: vi.fn(),
    setConfirmModal: vi.fn(),
    guests: [] as Guest[],
    groups: [],
    tables: [],
    refreshData: vi.fn().mockResolvedValue(undefined),
    loadLogs: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as never);
}

beforeEach(() => {
  sessionStorage.clear();
  toastSuccess = vi.fn();
  toastError = vi.fn();
  toastInfo = vi.fn();
  useToastMock.mockReturnValue({ success: toastSuccess, error: toastError, info: toastInfo, toast: vi.fn() });
  exportMassSendingCsvMock.mockReset();
  logSentMessageMock.mockReset().mockResolvedValue(true);
  vi.mocked(useWhatsAppStatus).mockReturnValue("connected");
});

describe("<MessagesSection />", () => {
  it("renders nothing without an invitation", () => {
    mockContext({ inv: null });
    const { container } = render(<MessagesSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the empty state when there are no NOT_SENT guests", () => {
    mockContext({ guests: [makeGuest({ status: "CONFIRMED" })] });
    render(<MessagesSection />);
    expect(screen.getByText("Tudo em dia")).toBeInTheDocument();
  });

  it("with no guests at all, only leads to adding the first", async () => {
    const setActiveSection = vi.fn();
    mockContext({ guests: [], setActiveSection, inv: { id: "inv1", slug: "sabado", status: "DRAFT" } as Invitation });
    const user = userEvent.setup();
    render(<MessagesSection />);
    expect(screen.queryByText("Tudo em dia")).not.toBeInTheDocument();
    expect(screen.queryByText("O convite ainda é um rascunho.")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Adicionar o primeiro convidado" }));
    expect(setActiveSection).toHaveBeenCalledWith("guests");
  });

  it("shows one notice at a time: to publish, then how sending works", () => {
    vi.mocked(useWhatsAppStatus).mockReturnValue("not_configured");
    mockContext({ guests: [makeGuest()], inv: { id: "inv1", slug: "sabado", status: "DRAFT" } as Invitation });
    render(<MessagesSection />);
    expect(screen.getByText("O convite ainda é um rascunho.")).toBeInTheDocument();
    expect(screen.queryByText("Enviar abre o seu WhatsApp")).not.toBeInTheDocument();
  });

  it("lists a guest matching the default NOT_SENT bucket", () => {
    mockContext({ guests: [makeGuest({ status: "PENDING" })] });
    render(<MessagesSection />);
    expect(within(screen.getByRole("table")).getByText("Ana")).toBeInTheDocument();
  });

  it("filters to one guest group, and selects everyone in it", async () => {
    mockContext({
      groups: [{ id: "fam", name: "Família da Noiva", invitationId: "inv1" }],
      guests: [
        makeGuest({ id: "1", name: "Ana", groupId: "fam" }),
        makeGuest({ id: "2", name: "Bruno", groupId: "fam" }),
        makeGuest({ id: "3", name: "Carla" }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);
    expect(screen.getByRole("button", { name: /Todos os grupos/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Família da Noiva/ }));
    const table = screen.getByRole("table");
    expect(within(table).getByText("Ana")).toBeInTheDocument();
    expect(within(table).queryByText("Carla")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Selecionar todos os desta lista" }));
    expect(screen.getByText("2 selecionados")).toBeInTheDocument();
  });

  it("opens on the failed sends from the overview's link", () => {
    navigation.search = "section=broadcast&lista=falharam";
    mockContext({ guests: [makeGuest({ id: "1", name: "Ana", lastMessageStatus: "FAILED", lastMessageChannel: "WHATSAPP" }), makeGuest({ id: "2", name: "Bruno" })] });
    render(<MessagesSection />);
    expect(within(screen.getByRole("table")).getByText("Ana")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).queryByText("Bruno")).not.toBeInTheDocument();
    navigation.search = "";
  });

  it("on a phone draws the cards, not the table, with a select-all of their own", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    mockContext({ guests: [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno", phone: undefined })] });
    const user = userEvent.setup();
    render(<MessagesSection />);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Selecionar todos (2)" }));
    expect(screen.getByRole("checkbox", { name: "Selecionar Ana" })).toBeChecked();
    expect(screen.getByText("1 sem telemóvel")).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it("a birthday isn't offered the gift-list message, which only a wedding has", async () => {
    mockContext({
      inv: { id: "inv1", slug: "festa", type: "birthday", status: "PUBLISHED", registryStore: "CASA DAS LOIÇAS", showRegistry: true } as Invitation,
      guests: [makeGuest(), makeGuest({ id: "g2", name: "Rui" })],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);
    await user.click(screen.getByRole("checkbox", { name: "Selecionar todos os desta lista" }));
    expect(screen.getByText(/2 selecionados/)).toBeInTheDocument();
    expect(screen.queryByText(/Lista de presentes/)).not.toBeInTheDocument();
  });

  it("never sends the gift list twice from the selection: guests who already got it are counted out", async () => {
    mockContext({
      inv: { id: "inv1", slug: "sabado", status: "PUBLISHED", registryStore: "CASA DAS LOIÇAS", showRegistry: true } as Invitation,
      guests: [
        makeGuest({ id: "1", name: "Ana", status: "CONFIRMED" }),
        makeGuest({ id: "2", name: "Bruno", status: "CONFIRMED", registryNotifiedAt: "2026-11-09T19:00:00Z" }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);
    await user.click(screen.getByRole("button", { name: /Confirmados/ }));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]);
    expect(screen.getByRole("button", { name: /Lista de presentes \(1\)/ })).toBeInTheDocument();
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

    await user.click(screen.getByText("Confirmados"));
    expect(within(table()).getByText("Ana")).toBeInTheDocument();
  });

  it("disables export when the bucket is empty, and exports with a success toast otherwise", async () => {
    const user = userEvent.setup();
    mockContext({ guests: [makeGuest({ status: "CONFIRMED" })] });
    const { rerender } = render(<MessagesSection />);
    expect(screen.getByText(/Exportar/).closest("button")).toBeDisabled();

    mockContext({ guests: [makeGuest()] });
    exportMassSendingCsvMock.mockReturnValue(true);
    rerender(<MessagesSection />);
    await user.click(screen.getByText(/Exportar/));
    expect(toastSuccess).toHaveBeenCalledWith("Lista exportada com sucesso!");
  });

  it("has no message editor: WhatsApp sends the approved templates", () => {
    mockContext({ guests: [makeGuest()] });
    render(<MessagesSection />);
    expect(screen.queryByRole("button", { name: "Editar mensagens" })).not.toBeInTheDocument();
    expect(screen.getByText(/Recebem o modelo/)).toBeInTheDocument();
  });

  it("sends a single guest via the row action modal and refreshes data on success", async () => {
    const refreshData = vi.fn().mockResolvedValue(undefined);
    mockContext({ guests: [makeGuest()], refreshData });
    const user = userEvent.setup();
    render(<MessagesSection />);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ template: { name: "vitana_lembrete_convite", preview: "Estimado(a) Ana, ainda não recebemos a sua resposta.", imageHeader: false } }),
    } as Response));
    await user.click(within(screen.getByRole("table")).getByText("Enviar"));
    await screen.findByText(/ainda não recebemos a sua resposta/);
    await user.click(screen.getByText("WhatsApp"));

    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", ""));
    vi.unstubAllGlobals();
    await waitFor(() => expect(refreshData).toHaveBeenCalled());
    expect(toastSuccess).toHaveBeenCalledWith("Mensagem enviada para Ana!");
  });

  it("refreshes after a failed single send too, so the guest shows as failed", async () => {
    const refreshData = vi.fn().mockResolvedValue(undefined);
    mockContext({ guests: [makeGuest()], refreshData });
    logSentMessageMock.mockResolvedValue(false);
    const user = userEvent.setup();
    render(<MessagesSection />);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ template: { name: "vitana_lembrete_convite", preview: "Estimado(a) Ana, olá.", imageHeader: false } }),
    } as Response));
    await user.click(within(screen.getByRole("table")).getByText("Enviar"));
    await screen.findByText(/Estimado\(a\) Ana, olá/);
    await user.click(screen.getByText("WhatsApp"));

    await waitFor(() => expect(refreshData).toHaveBeenCalled());
    vi.unstubAllGlobals();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it("selects a guest and sends a bulk WhatsApp run through the selection toolbar, after a confirmation", async () => {
    const setConfirmModal = vi.fn();
    mockContext({ setConfirmModal, guests: [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" })] });
    const user = userEvent.setup();
    render(<MessagesSection />);

    // Select "Ana" via her row checkbox in the desktop table (index 0 is the header select-all).
    const tableCheckboxes = within(screen.getByRole("table")).getAllByRole("checkbox");
    await user.click(tableCheckboxes[1]);

    await user.click(screen.getByText(/Enviar por WhatsApp \(1\)/));
    expect(setConfirmModal).toHaveBeenCalledWith(expect.objectContaining({ title: "Enviar mensagem a Ana?" }));
    expect(logSentMessageMock).not.toHaveBeenCalled();
    await act(async () => setConfirmModal.mock.calls[0][0].onConfirm());
    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledWith("1", "WHATSAPP"));
    expect(screen.getByText(/A enviar mensagens|Envio concluído/)).toBeInTheDocument();
  });

  it("refreshes the guest list after a cancelled bulk send, for the guests already messaged", async () => {
    const refreshData = vi.fn().mockResolvedValue(undefined);
    const setConfirmModal = vi.fn();
    mockContext({ setConfirmModal, guests: [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" })], refreshData });
    let finishFirst: (ok: boolean) => void = () => {};
    logSentMessageMock.mockImplementationOnce(() => new Promise((resolve) => { finishFirst = resolve; }));
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]);
    await user.click(screen.getByText(/Enviar por WhatsApp \(2\)/));
    await act(async () => setConfirmModal.mock.calls[0][0].onConfirm());
    await user.click(await screen.findByText("Cancelar"));
    expect(refreshData).not.toHaveBeenCalled();
    await act(async () => finishFirst(true));

    expect(await screen.findByText("Envio cancelado")).toBeInTheDocument();
    expect(logSentMessageMock).toHaveBeenCalledTimes(1);
    expect(refreshData).toHaveBeenCalledTimes(1);
  });

  it("says what a mixed selection sends, and leaves out guests who declined or were just messaged", async () => {
    const setConfirmModal = vi.fn();
    mockContext({
      setConfirmModal,
      guests: [
        makeGuest({ id: "1", name: "Ana" }),
        makeGuest({ id: "2", name: "Bruno", status: "CONFIRMED" }),
        makeGuest({ id: "3", name: "Carla", status: "DECLINED" }),
        makeGuest({ id: "4", name: "Dinis", lastMessageStatus: "SENT", lastMessageAt: new Date().toISOString() }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText("Todos"));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]); // select all
    await user.click(screen.getByText(/Enviar por WhatsApp \(4\)/));

    const modal = setConfirmModal.mock.calls[0][0];
    expect(modal.title).toBe("Enviar 2 mensagens por WhatsApp?");
    expect(modal.description).toContain("1 convite e a informação do dia a 1 confirmado.");
    expect(modal.note).toBe("Ficam de fora: 1 que recusou; e 1 sem resposta, contactado nos últimos 3 dias.");
    await act(async () => modal.onConfirm());
    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledTimes(2));
    expect(logSentMessageMock.mock.calls.map(([id]) => id)).toEqual(["1", "2"]);
  });

  it("leaves guests the automatic reminder just reached out of a bulk send", async () => {
    const setConfirmModal = vi.fn();
    const remindedAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const nudged: Partial<Guest> = { status: "PENDING", lastMessageStatus: "SENT", lastMessageChannel: "WHATSAPP", lastMessageAt: "2026-06-01T10:00:00Z" };
    mockContext({
      setConfirmModal,
      guests: [
        makeGuest({ id: "1", name: "Ana", ...nudged, rsvpReminderNotifiedAt: remindedAt }),
        makeGuest({ id: "2", name: "Bruno", ...nudged }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText("Sem resposta"));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]); // select all
    await user.click(screen.getByText(/Enviar por WhatsApp \(2\)/));
    const modal = setConfirmModal.mock.calls[0][0];
    expect(modal.note).toBe("Fica de fora: 1 sem resposta, contactado nos últimos 3 dias.");
    await act(async () => modal.onConfirm());

    await waitFor(() => expect(logSentMessageMock).toHaveBeenCalledTimes(1));
    expect(logSentMessageMock).toHaveBeenCalledWith("2", "WHATSAPP");
  });

  it("resends the invitation to the selected guests from the Sem resposta list, after a confirmation", async () => {
    const reached: Partial<Guest> = { status: "PENDING", lastMessageStatus: "SENT", lastMessageChannel: "WHATSAPP", lastMessageAt: "2026-06-01T10:00:00Z" };
    const setConfirmModal = vi.fn();
    vi.mocked(resendInvitation).mockReset().mockResolvedValue({ ok: true });
    mockContext({
      setConfirmModal,
      guests: [makeGuest({ id: "1", name: "Ana", ...reached }), makeGuest({ id: "2", name: "Bruno", ...reached, phone: undefined })],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText("Sem resposta"));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]); // select all
    await user.click(screen.getByRole("button", { name: "Reenviar convite (1)" }));

    expect(setConfirmModal).toHaveBeenCalledWith(expect.objectContaining({ title: "Reenviar o convite a 1 convidado?" }));
    expect(resendInvitation).not.toHaveBeenCalled();
    await act(async () => setConfirmModal.mock.calls[0][0].onConfirm());
    await waitFor(() => expect(resendInvitation).toHaveBeenCalledWith("1"));
    expect(resendInvitation).toHaveBeenCalledTimes(1);
    expect(logSentMessageMock).not.toHaveBeenCalled();
  });

  it("offers Reenviar convite only on the lists of guests who haven't answered", async () => {
    mockContext({ guests: [makeGuest({ id: "1", name: "Ana", status: "CONFIRMED" })] });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText(/Confirmados/));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[1]);
    expect(screen.queryByRole("button", { name: /Reenviar convite/ })).not.toBeInTheDocument();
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

    expect(toastInfo).toHaveBeenCalledWith("Nada para enviar. Fica de fora: 1 que já recebeu o agradecimento.");
    expect(logSentMessageMock).not.toHaveBeenCalled();
    expect(screen.queryByText(/A enviar mensagens|Envio concluído/)).not.toBeInTheDocument();
  });

  it("sends the thank-you to only the selected guests, leaving out who already got it, after a confirmation", async () => {
    const setConfirmModal = vi.fn();
    vi.mocked(sendThankYouMessage).mockReset().mockResolvedValue({ ok: true });
    mockContext({
      inv: { id: "inv1", slug: "sabado", status: "PUBLISHED", eventDate: "2026-06-20T15:00:00Z", brideName: "Ana", groomName: "Rui" } as Invitation,
      setConfirmModal,
      guests: [
        makeGuest({ id: "1", name: "Bia", status: "CONFIRMED" }),
        makeGuest({ id: "2", name: "Carla", status: "CONFIRMED", thankYouNotifiedAt: "2026-06-21T10:00:00Z" }),
        makeGuest({ id: "3", name: "Dino", status: "CONFIRMED" }),
      ],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);

    await user.click(screen.getByText(/Confirmados/));
    const boxes = within(screen.getByRole("table")).getAllByRole("checkbox");
    await user.click(boxes[1]); // Bia
    await user.click(boxes[2]); // Carla
    await user.click(screen.getByRole("button", { name: "Agradecimento (1)" }));

    expect(setConfirmModal).toHaveBeenCalledWith(expect.objectContaining({
      title: "Enviar o agradecimento a 1 convidado?",
      note: expect.stringContaining("1 selecionado já o recebeu e fica de fora."),
    }));
    await act(async () => setConfirmModal.mock.calls[0][0].onConfirm());
    await waitFor(() => expect(sendThankYouMessage).toHaveBeenCalledWith("1"));
    expect(sendThankYouMessage).toHaveBeenCalledTimes(1);
    expect(logSentMessageMock).not.toHaveBeenCalled();
  });

  it("keeps the thank-you button off before the wedding day", async () => {
    mockContext({
      inv: { id: "inv1", slug: "sabado", status: "PUBLISHED", eventDate: "2999-06-20T15:00:00Z" } as Invitation,
      guests: [makeGuest({ id: "1", name: "Bia", status: "CONFIRMED" })],
    });
    const user = userEvent.setup();
    render(<MessagesSection />);
    await user.click(screen.getByText(/Confirmados/));
    await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[1]);
    expect(screen.getByRole("button", { name: "Agradecimento (1)" })).toBeDisabled();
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

    await user.click(screen.getByText("Sem resposta"));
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

    await user.click(screen.getByText("Confirmados"));
    expect(within(screen.getByRole("table")).getByText("Confirmed One")).toBeInTheDocument();
    expect(screen.queryByText(/Página \d+ de \d+/)).not.toBeInTheDocument();
  });

  describe("getting the invites out", () => {
    it("asks to publish a draft instead of sending links that don't open", async () => {
      const togglePublish = vi.fn();
      mockContext({ inv: { id: "inv1", slug: "sabado", status: "DRAFT" } as Invitation, togglePublish, guests: [makeGuest()] });
      const user = userEvent.setup();
      render(<MessagesSection />);
      expect(screen.getByText("O convite ainda é um rascunho.")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /Enviar a todos/ }));
      expect(togglePublish).toHaveBeenCalled();
    });

    it("sends to everyone in the list after one confirmation, without selecting them", async () => {
      const setConfirmModal = vi.fn();
      mockContext({ setConfirmModal, guests: [makeGuest({ id: "1" }), makeGuest({ id: "2", phone: "" })] });
      const user = userEvent.setup();
      render(<MessagesSection />);
      await user.click(screen.getByRole("button", { name: "Enviar a todos (1)" }));
      const modal = setConfirmModal.mock.calls[0][0];
      expect(modal.title).toBe("Enviar 1 convite por WhatsApp?");
      expect(modal.note).toBe("Fica de fora: 1 sem número de telemóvel.");
    });

    const birthday = (eventDate: string) => ({ id: "inv1", slug: "festa", status: "PUBLISHED", type: "birthday", honoreeName: "Kiara", honoreePronoun: "ela", honoreeAge: 1, eventDate }) as Invitation;
    const confirmed = [
      makeGuest({ id: "1", status: "CONFIRMED", lastMessageStatus: "SENT" }),
      makeGuest({ id: "2", status: "CONFIRMED", phone: "" }),
      makeGuest({ id: "3", name: "Rui", status: "PENDING" }),
    ];

    it("sends the day's details to every confirmed guest, showing the exact message first", async () => {
      const setConfirmModal = vi.fn();
      mockContext({ setConfirmModal, inv: birthday("2999-01-09T00:00:00.000Z"), guests: confirmed });
      const user = userEvent.setup();
      render(<MessagesSection />);
      await user.click(screen.getByText("Confirmados"));
      expect(screen.getByText("1 convidado nesta lista pode receber a informação do dia por WhatsApp.")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Enviar a todos (1)" }));
      const modal = setConfirmModal.mock.calls[0][0];
      expect(modal.title).toBe("Enviar a informação do dia a 1 convidado?");
      expect(modal.preview).toContain("Aproxima-se o 1.º aniversário da Kiara");
      expect(modal.note).toContain("Fica de fora: 1 sem número de telemóvel.");
    });

    it("doesn't offer the day's details once the day has come", async () => {
      mockContext({ inv: birthday("2020-01-09T00:00:00.000Z"), guests: confirmed });
      const user = userEvent.setup();
      render(<MessagesSection />);
      await user.click(screen.getByText("Confirmados"));
      expect(screen.queryByRole("button", { name: /Enviar a todos/ })).not.toBeInTheDocument();
    });

    it("without the app's WhatsApp, sends from the owner's own WhatsApp and marks the guest contacted", async () => {
      vi.mocked(useWhatsAppStatus).mockReturnValue("not_configured");
      logSentMessageMock.mockResolvedValue(true);
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      const ask = vi.fn();
      mockContext({ guests: [makeGuest()], setConfirmModal: ask });
      const user = userEvent.setup();
      render(<MessagesSection />);
      expect(screen.getByText("Enviar abre o seu WhatsApp")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Enviar a todos/ })).not.toBeInTheDocument();
      await user.click(within(screen.getByRole("table")).getByRole("button", { name: /Enviar/ }));
      expect(open).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/258841234567\?text=.+ana/), "_blank", "noopener");
      // Opening WhatsApp isn't sending: it asks first, and "Ainda não" leaves the guest to send to.
      expect(logSentMessageMock).not.toHaveBeenCalled();
      const question = ask.mock.lastCall![0];
      expect(question).toMatchObject({ title: "Enviou a mensagem a Ana?", confirmText: "Sim, enviei", cancelText: "Ainda não" });
      question.onCancel();
      expect(logSentMessageMock).not.toHaveBeenCalled();
      question.onConfirm();
      expect(logSentMessageMock).toHaveBeenCalledWith("g1", "MANUAL", expect.stringContaining("/ana"));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      open.mockRestore();
    });

    it("asks whether it was sent even if the phone reloaded the page meanwhile", async () => {
      vi.mocked(useWhatsAppStatus).mockReturnValue("not_configured");
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      const ask = vi.fn();
      mockContext({ guests: [makeGuest()], setConfirmModal: ask });
      const user = userEvent.setup();
      const { unmount } = render(<MessagesSection />);
      expect(ask).not.toHaveBeenCalled();
      await user.click(within(screen.getByRole("table")).getByRole("button", { name: /Enviar/ }));
      unmount();
      render(<MessagesSection />).unmount();
      expect(ask).toHaveBeenCalledTimes(2);
      ask.mock.lastCall![0].onCancel();
      render(<MessagesSection />);
      expect(ask).toHaveBeenCalledTimes(2);
      open.mockRestore();
    });

    it("on the free plan sends from the owner's own WhatsApp too, with nothing in bulk", async () => {
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      mockContext({ guests: [makeGuest()] });
      const user = userEvent.setup();
      render(<InstanceProvider value={{ mode: "platform", sales: { whatsapp: null, email: null }, photoBase: null }}><MessagesSection /></InstanceProvider>);
      expect(screen.getByRole("link", { name: "Ver os planos" })).toHaveAttribute("href", "/dashboard/inv1#plano");
      await user.click(within(screen.getByRole("table")).getAllByRole("checkbox")[0]);
      expect(screen.getByRole("button", { name: "Marcar como contactado" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Enviar por WhatsApp \(/ })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Lista de presentes/ })).not.toBeInTheDocument();
      await user.click(within(screen.getByRole("table")).getByRole("button", { name: /Enviar/ }));
      expect(open).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/258841234567/), "_blank", "noopener");
      open.mockRestore();
    });
  });
});
