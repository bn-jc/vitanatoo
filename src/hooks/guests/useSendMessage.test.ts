import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSendMessage, useBulkWhatsAppSend } from "./useSendMessage";
import * as invitations from "@/lib/invitations";
import type { Guest } from "@/lib/invitations";

vi.mock("@/lib/invitations", async () => {
  const actual = await vi.importActual<typeof import("@/lib/invitations")>("@/lib/invitations");
  return { ...actual, logSentMessage: vi.fn(), openSMSShare: vi.fn() };
});

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

const logSentMessageMock = vi.mocked(invitations.logSentMessage);
const openSMSShareMock = vi.mocked(invitations.openSMSShare);

beforeEach(() => {
  logSentMessageMock.mockReset().mockResolvedValue(true);
  openSMSShareMock.mockReset();
});

describe("useSendMessage", () => {
  it("logs a WhatsApp send without opening an SMS link", async () => {
    const { result } = renderHook(() => useSendMessage());
    const guest = makeGuest();
    let ok: boolean = false;
    await act(async () => {
      ok = await result.current.sendOne(guest, "WHATSAPP", "olá");
    });
    expect(ok).toBe(true);
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", "olá");
    expect(openSMSShareMock).not.toHaveBeenCalled();
  });

  it("opens the native SMS composer and logs the SMS send", async () => {
    const { result } = renderHook(() => useSendMessage());
    const guest = makeGuest({ phone: "841111111" });
    await act(async () => {
      await result.current.sendOne(guest, "SMS", "olá");
    });
    expect(openSMSShareMock).toHaveBeenCalledWith({ phone: "841111111", message: "olá" });
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "SMS", "olá");
  });

  it("logs a MANUAL mark-as-contacted without opening any channel", async () => {
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current.sendOne(makeGuest(), "MANUAL", "contactado por telefone");
    });
    expect(openSMSShareMock).not.toHaveBeenCalled();
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "MANUAL", "contactado por telefone");
  });

  it("propagates a failed send", async () => {
    logSentMessageMock.mockResolvedValue(false);
    const { result } = renderHook(() => useSendMessage());
    let ok: boolean = true;
    await act(async () => {
      ok = await result.current.sendOne(makeGuest(), "WHATSAPP", "olá");
    });
    expect(ok).toBe(false);
  });
});

describe("useBulkWhatsAppSend", () => {
  it("sends every guest sequentially and reports sent/failed counts", async () => {
    logSentMessageMock
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" }), makeGuest({ id: "3" })];
    const { result } = renderHook(() => useBulkWhatsAppSend());

    await act(async () => {
      await result.current.start(guests, (g) => `olá ${g.id}`);
    });

    expect(logSentMessageMock).toHaveBeenNthCalledWith(1, "1", "WHATSAPP", "olá 1");
    expect(logSentMessageMock).toHaveBeenNthCalledWith(2, "2", "WHATSAPP", "olá 2");
    expect(logSentMessageMock).toHaveBeenNthCalledWith(3, "3", "WHATSAPP", "olá 3");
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
      runPromise = result.current.start(guests, () => "olá");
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
    expect(result.current.running).toBe(false);
  });

  it("reset clears statuses", async () => {
    logSentMessageMock.mockResolvedValue(true);
    const { result } = renderHook(() => useBulkWhatsAppSend());
    await act(async () => {
      await result.current.start([makeGuest({ id: "1" })], () => "olá");
    });
    expect(Object.keys(result.current.statuses)).toHaveLength(1);
    act(() => result.current.reset());
    expect(result.current.statuses).toEqual({});
  });
});
