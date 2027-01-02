import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSendMessage, useBulkWhatsAppSend } from "./useSendMessage";
import * as invitations from "@/lib/invitations";
import type { Guest } from "@/lib/invitations";

vi.mock("@/lib/invitations", async () => {
  const actual = await vi.importActual<typeof import("@/lib/invitations")>("@/lib/invitations");
  return { ...actual, logSentMessage: vi.fn(), resendInvitation: vi.fn(), sendThankYouMessage: vi.fn() };
});

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

const logSentMessageMock = vi.mocked(invitations.logSentMessage);
const resendInvitationMock = vi.mocked(invitations.resendInvitation);
const sendThankYouMock = vi.mocked(invitations.sendThankYouMessage);

beforeEach(() => {
  logSentMessageMock.mockReset().mockResolvedValue(true);
});

describe("useSendMessage", () => {
  it("sends a WhatsApp (the server picks the template)", async () => {
    const { result } = renderHook(() => useSendMessage());
    const guest = makeGuest();
    let ok: boolean = false;
    await act(async () => {
      ok = await result.current.sendOne(guest, "WHATSAPP");
    });
    expect(ok).toBe(true);
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", "");
  });

  it("logs a MANUAL mark-as-contacted", async () => {
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current.sendOne(makeGuest(), "MANUAL", "contactado por telefone");
    });
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "MANUAL", "contactado por telefone");
  });

  it("propagates a failed send", async () => {
    logSentMessageMock.mockResolvedValue(false);
    const { result } = renderHook(() => useSendMessage());
    let ok: boolean = true;
    await act(async () => {
      ok = await result.current.sendOne(makeGuest(), "WHATSAPP");
    });
    expect(ok).toBe(false);
  });
});

describe("useBulkWhatsAppSend", () => {
  it("sends the thank-you to each guest when asked to", async () => {
    sendThankYouMock.mockReset()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ error: "Falha ao enviar mensagem via WhatsApp." });
    const { result } = renderHook(() => useBulkWhatsAppSend());
    await act(async () => {
      await result.current.start([makeGuest({ id: "1" }), makeGuest({ id: "2" })], { thankYou: true });
    });
    expect(sendThankYouMock).toHaveBeenNthCalledWith(1, "1");
    expect(sendThankYouMock).toHaveBeenNthCalledWith(2, "2");
    expect(logSentMessageMock).not.toHaveBeenCalled();
    expect(result.current.statuses).toEqual({ "1": "sent", "2": "failed" });
  });

  it("resends the invitation to each guest when asked to, instead of the template that fits them", async () => {
    resendInvitationMock.mockReset()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ error: "Falha ao enviar mensagem via WhatsApp." });
    const { result } = renderHook(() => useBulkWhatsAppSend());
    await act(async () => {
      await result.current.start([makeGuest({ id: "1" }), makeGuest({ id: "2" })], { resendInvite: true });
    });
    expect(resendInvitationMock).toHaveBeenNthCalledWith(1, "1");
    expect(resendInvitationMock).toHaveBeenNthCalledWith(2, "2");
    expect(logSentMessageMock).not.toHaveBeenCalled();
    expect(result.current.statuses).toEqual({ "1": "sent", "2": "failed" });
  });

  it("sends every guest sequentially and reports sent/failed counts", async () => {
    logSentMessageMock
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" }), makeGuest({ id: "3" })];
    const { result } = renderHook(() => useBulkWhatsAppSend());

    await act(async () => {
      await result.current.start(guests);
    });

    expect(logSentMessageMock).toHaveBeenNthCalledWith(1, "1", "WHATSAPP");
    expect(logSentMessageMock).toHaveBeenNthCalledWith(2, "2", "WHATSAPP");
    expect(logSentMessageMock).toHaveBeenNthCalledWith(3, "3", "WHATSAPP");
    expect(result.current.statuses).toEqual({ "1": "sent", "2": "failed", "3": "sent" });
    expect(result.current.sentCount).toBe(2);
    expect(result.current.failedCount).toBe(1);
    expect(result.current.done).toBe(true);
    expect(result.current.running).toBe(false);
  });

  it("stops queued sends once cancelled", async () => {
    let resolveSecond: (v: boolean) => void = () => {};
    logSentMessageMock
      .mockResolvedValueOnce(true)
      .mockImplementationOnce(() => new Promise((resolve) => { resolveSecond = resolve; }));
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" }), makeGuest({ id: "3" })];
    const { result } = renderHook(() => useBulkWhatsAppSend());

    let runPromise: Promise<void> = Promise.resolve();
    act(() => {
      runPromise = result.current.start(guests);
    });

    await waitFor(() => expect(result.current.statuses["2"]).toBe("sending"));
    act(() => result.current.cancel());
    await act(async () => {
      resolveSecond(true);
      await runPromise;
    });

    // Guest "3" was seeded as "queued" up front but never actually dispatched.
    expect(result.current.statuses["3"]).toBe("queued");
    expect(logSentMessageMock).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ running: false, done: false, cancelled: true, finished: true });
  });

  it("keeps the earlier results when the failed ones are repeated", async () => {
    logSentMessageMock.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const { result } = renderHook(() => useBulkWhatsAppSend());
    await act(() => result.current.start([makeGuest({ id: "1" }), makeGuest({ id: "2" })]));
    await act(() => result.current.start([makeGuest({ id: "2" })]));
    expect(result.current.statuses).toEqual({ "1": "sent", "2": "sent" });
    expect(result.current).toMatchObject({ sentCount: 2, failedCount: 0, done: true });
  });

  it("reset clears statuses", async () => {
    logSentMessageMock.mockResolvedValue(true);
    const { result } = renderHook(() => useBulkWhatsAppSend());
    await act(async () => {
      await result.current.start([makeGuest({ id: "1" })]);
    });
    expect(Object.keys(result.current.statuses)).toHaveLength(1);
    act(() => result.current.reset());
    expect(result.current.statuses).toEqual({});
  });
});
