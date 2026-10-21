import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSendMessage, useBulkWhatsAppSend } from "./useSendMessage";
import * as invitations from "@/lib/invitations";
import type { Guest } from "@/lib/invitations";

vi.mock("@/lib/invitations", async () => {
  const actual = await vi.importActual<typeof import("@/lib/invitations")>("@/lib/invitations");
  return { ...actual, logSentMessage: vi.fn() };
});

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

const logSentMessageMock = vi.mocked(invitations.logSentMessage);
const noGaps = (count: number) => Array(Math.max(count - 1, 0)).fill(0);

beforeEach(() => {
  logSentMessageMock.mockReset().mockResolvedValue(true);
});

describe("useSendMessage", () => {
  it("logs a WhatsApp send", async () => {
    const { result } = renderHook(() => useSendMessage());
    const guest = makeGuest();
    let ok: boolean = false;
    await act(async () => {
      ok = await result.current.sendOne(guest, "WHATSAPP", "olá");
    });
    expect(ok).toBe(true);
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", "olá", false);
  });

  it("logs a MANUAL mark-as-contacted", async () => {
    const { result } = renderHook(() => useSendMessage());
    await act(async () => {
      await result.current.sendOne(makeGuest(), "MANUAL", "contactado por telefone");
    });
    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "MANUAL", "contactado por telefone", false);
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
    const { result } = renderHook(() => useBulkWhatsAppSend(noGaps));

    await act(async () => {
      await result.current.start(guests, (g) => `olá ${g.id}`);
    });

    expect(logSentMessageMock).toHaveBeenNthCalledWith(1, "1", "WHATSAPP", "olá 1", false, expect.any(Function));
    expect(logSentMessageMock).toHaveBeenNthCalledWith(2, "2", "WHATSAPP", "olá 2", false, expect.any(Function));
    expect(logSentMessageMock).toHaveBeenNthCalledWith(3, "3", "WHATSAPP", "olá 3", false, expect.any(Function));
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
    const { result } = renderHook(() => useBulkWhatsAppSend(noGaps));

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

  it("waits out the server's busy answer in the countdown, then tries the same guest again", async () => {
    let busy: (ms: number) => Promise<boolean> = async () => true;
    let goOn: Promise<boolean> = Promise.resolve(false);
    logSentMessageMock.mockImplementationOnce(async (_id, _channel, _message, _withImage, onBusy) => {
      busy = onBusy!;
      goOn = busy(20_000);
      return goOn;
    });
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useBulkWhatsAppSend(noGaps));
      let runPromise: Promise<void> = Promise.resolve();
      act(() => { runPromise = result.current.start([makeGuest({ id: "1" })], () => "olá"); });
      await act(async () => {});
      expect(result.current.nextSendAt).not.toBeNull();

      await act(async () => {
        vi.advanceTimersByTime(20_000);
        await runPromise;
      });
      expect(await goOn).toBe(true);
      expect(result.current.nextSendAt).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("cancelling while WhatsApp is busy leaves that guest unsent", async () => {
    logSentMessageMock.mockImplementationOnce(async (_id, _channel, _message, _withImage, onBusy) => (await onBusy!(60_000)) && true);
    const { result } = renderHook(() => useBulkWhatsAppSend(noGaps));
    let runPromise: Promise<void> = Promise.resolve();
    act(() => { runPromise = result.current.start([makeGuest({ id: "1" }), makeGuest({ id: "2" })], () => "olá"); });
    await waitFor(() => expect(result.current.nextSendAt).not.toBeNull());
    await act(async () => {
      result.current.cancel();
      await runPromise;
    });
    expect(result.current.statuses).toEqual({ "1": "queued", "2": "queued" });
    expect(logSentMessageMock).toHaveBeenCalledTimes(1);
  });

  it("reset clears statuses", async () => {
    logSentMessageMock.mockResolvedValue(true);
    const { result } = renderHook(() => useBulkWhatsAppSend(noGaps));
    await act(async () => {
      await result.current.start([makeGuest({ id: "1" })], () => "olá");
    });
    expect(Object.keys(result.current.statuses)).toHaveLength(1);
    act(() => result.current.reset());
    expect(result.current.statuses).toEqual({});
  });

  it("waits the given gap between messages, and cancelling cuts the wait short", async () => {
    vi.useFakeTimers();
    try {
      const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
      const { result } = renderHook(() => useBulkWhatsAppSend(() => [30_000]));

      let runPromise: Promise<void> = Promise.resolve();
      await act(async () => {
        runPromise = result.current.start(guests, () => "olá");
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(logSentMessageMock).toHaveBeenCalledTimes(1);
      expect(result.current.nextSendAt).not.toBeNull();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_000);
      });
      expect(logSentMessageMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        result.current.cancel();
        await runPromise;
      });
      expect(logSentMessageMock).toHaveBeenCalledTimes(1);
      expect(result.current.statuses["2"]).toBe("queued");
      expect(result.current.running).toBe(false);
      expect(result.current.nextSendAt).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sends the next message once the gap has passed", async () => {
    vi.useFakeTimers();
    try {
      const guests = [makeGuest({ id: "1" }), makeGuest({ id: "2" })];
      const { result } = renderHook(() => useBulkWhatsAppSend(() => [30_000]));
      await act(async () => {
        const run = result.current.start(guests, () => "olá");
        await vi.advanceTimersByTimeAsync(30_000);
        await run;
      });
      expect(logSentMessageMock).toHaveBeenCalledTimes(2);
      expect(result.current.done).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
