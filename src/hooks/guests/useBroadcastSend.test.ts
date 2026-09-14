import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return {
    ...actual,
    openSMSShare: vi.fn(),
    logSentMessage: vi.fn(),
  };
});

import { openSMSShare, logSentMessage, type Guest } from "@/lib/invitations";
import { useBroadcastSend } from "./useBroadcastSend";

const openSMSShareMock = vi.mocked(openSMSShare);
const logSentMessageMock = vi.mocked(logSentMessage);

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", slug: "ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides } as Guest;
}

function setup(overrides: Partial<Parameters<typeof useBroadcastSend>[0]> = {}) {
  const markAsShared = vi.fn();
  const loadLogs = vi.fn().mockResolvedValue(undefined);
  const startAutoAdvance = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();

  const { result } = renderHook(() =>
    useBroadcastSend({
      eventSlug: "sabado",
      broadcastFilter: "NOT_SENT",
      waTemplate: "WA {{nome}}: {{link}}",
      nudgeTemplate: "NUDGE {{nome}}",
      infoTemplate: "INFO {{nome}}",
      sharedGuestIds: [],
      markAsShared,
      loadLogs,
      startAutoAdvance,
      onSuccess,
      onError,
      ...overrides,
    })
  );

  return { result, markAsShared, loadLogs, startAutoAdvance, onSuccess, onError };
}

beforeEach(() => {
  localStorage.clear();
  openSMSShareMock.mockReset();
  logSentMessageMock.mockReset().mockResolvedValue(true);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getBroadcastMessage", () => {
  it("uses waTemplate for NOT_SENT (and substitutes {{nome}}/{{link}})", () => {
    const { result } = setup({ broadcastFilter: "NOT_SENT" });
    const msg = result.current.getBroadcastMessage(makeGuest());
    expect(msg).toContain("WA Ana:");
    expect(msg).toContain("/sabado/ana");
  });

  it("uses nudgeTemplate for NUDGE", () => {
    const { result } = setup({ broadcastFilter: "NUDGE" });
    expect(result.current.getBroadcastMessage(makeGuest())).toContain("NUDGE Ana");
  });

  it("uses infoTemplate for CONFIRMED", () => {
    const { result } = setup({ broadcastFilter: "CONFIRMED" });
    expect(result.current.getBroadcastMessage(makeGuest())).toContain("INFO Ana");
  });

  it("ALL: uses infoTemplate for a confirmed guest", () => {
    const { result } = setup({ broadcastFilter: "ALL" });
    expect(result.current.getBroadcastMessage(makeGuest({ status: "CONFIRMED" }))).toContain("INFO Ana");
  });

  it("ALL: uses nudgeTemplate for a non-confirmed guest already shared with", () => {
    const { result } = setup({ broadcastFilter: "ALL", sharedGuestIds: ["g1"] });
    expect(result.current.getBroadcastMessage(makeGuest({ status: "PENDING" }))).toContain("NUDGE Ana");
  });

  it("ALL: uses waTemplate for a non-confirmed, not-yet-shared guest", () => {
    const { result } = setup({ broadcastFilter: "ALL", sharedGuestIds: [] });
    expect(result.current.getBroadcastMessage(makeGuest({ status: "PENDING" }))).toContain("WA Ana");
  });
});

describe("handleBroadcastWhatsAppShare", () => {
  it("sends via logSentMessage, marks shared, shows overlay/confetti, and starts auto-advance on success", async () => {
    const { result, markAsShared, startAutoAdvance } = setup();
    const guest = makeGuest();

    await act(async () => {
      await result.current.handleBroadcastWhatsAppShare(guest);
    });

    expect(logSentMessageMock).toHaveBeenCalledWith("g1", "WHATSAPP", expect.any(String));
    expect(markAsShared).toHaveBeenCalledWith("g1");
    expect(result.current.confettiGuestId).toBe("g1");
    expect(result.current.sentOverlayGuestId).toBe("g1");
    expect(startAutoAdvance).toHaveBeenCalled();
  });

  it("toggles sendingWhatsApp around the send", async () => {
    const { result } = setup();

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleBroadcastWhatsAppShare(makeGuest());
    });
    expect(result.current.sendingWhatsApp).toBe(true);

    await act(async () => {
      await pending;
    });
    expect(result.current.sendingWhatsApp).toBe(false);
  });

  it("clears the overlay/confetti state after 1.8s", async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.handleBroadcastWhatsAppShare(makeGuest());
    });
    expect(result.current.confettiGuestId).toBe("g1");
    act(() => vi.advanceTimersByTime(1800));
    expect(result.current.confettiGuestId).toBeNull();
    expect(result.current.sentOverlayGuestId).toBeNull();
  });

  it("dismisses the swipe hint (persisting to localStorage) the first time only", async () => {
    const { result } = setup();
    expect(result.current.swipeHintShown).toBe(false);
    await act(async () => {
      await result.current.handleBroadcastWhatsAppShare(makeGuest());
    });
    expect(result.current.swipeHintShown).toBe(true);
    expect(localStorage.getItem("vitanatoo_swipe_hint_shown")).toBe("1");
  });

  it("refreshes the logs and reports success when sending succeeds", async () => {
    logSentMessageMock.mockResolvedValue(true);
    const { result, loadLogs, onSuccess } = setup();
    await act(async () => {
      await result.current.handleBroadcastWhatsAppShare(makeGuest({ name: "Ana" }));
    });
    expect(loadLogs).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("✅ Mensagem enviada para Ana!");
  });

  it("reports an error, skips marking as shared, and skips refreshing logs when sending fails", async () => {
    logSentMessageMock.mockResolvedValue(false);
    const { result, loadLogs, markAsShared, onError, onSuccess } = setup();

    await act(async () => {
      await result.current.handleBroadcastWhatsAppShare(makeGuest({ name: "Ana" }));
    });

    expect(markAsShared).not.toHaveBeenCalled();
    expect(loadLogs).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Erro ao enviar mensagem por WhatsApp para Ana.");
  });
});

describe("handleBroadcastSMSSend", () => {
  it("toggles sendingSMS around the send, and reports success when logging succeeds", async () => {
    logSentMessageMock.mockResolvedValue(true);
    const { result, loadLogs, onSuccess, markAsShared } = setup();

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleBroadcastSMSSend(makeGuest({ name: "Ana" }));
    });
    expect(result.current.sendingSMS).toBe(true);

    await act(async () => {
      await pending;
    });

    expect(openSMSShareMock).toHaveBeenCalled();
    expect(markAsShared).toHaveBeenCalledWith("g1");
    expect(result.current.sendingSMS).toBe(false);
    expect(loadLogs).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledWith("✅ Mensagem de SMS aberta para Ana!");
  });

  it("reports an error and skips refreshing logs when logging the SMS fails", async () => {
    logSentMessageMock.mockResolvedValue(false);
    const { result, loadLogs, onError, onSuccess } = setup();

    await act(async () => {
      await result.current.handleBroadcastSMSSend(makeGuest());
    });

    expect(loadLogs).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Erro ao registar o envio de SMS.");
  });
});
