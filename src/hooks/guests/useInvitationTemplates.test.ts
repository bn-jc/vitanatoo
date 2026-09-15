import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useInvitationTemplates } from "./useInvitationTemplates";
import * as invitations from "@/lib/invitations";
import type { Invitation } from "@/lib/invitations";
import { DEFAULT_WA_TEMPLATE, DEFAULT_NUDGE_TEMPLATE, DEFAULT_INFO_TEMPLATE } from "@/lib/guests/messageTemplates";

vi.mock("@/lib/invitations", async () => {
  const actual = await vi.importActual<typeof import("@/lib/invitations")>("@/lib/invitations");
  return { ...actual, saveInvitation: vi.fn() };
});

const saveInvitationMock = vi.mocked(invitations.saveInvitation);

function makeInv(overrides: Partial<Invitation> = {}): Invitation {
  return {
    id: "inv1",
    title: "Casamento",
    brideName: "Ana",
    groomName: "Bruno",
    status: "DRAFT",
    createdAt: "2026-01-01T00:00:00Z",
    showCountdown: true,
    showVideo: false,
    showGuestbook: true,
    galleryImages: [],
    showStory: true,
    showProgram: true,
    programItems: [],
    showSeating: false,
    showRegistry: false,
    registryItems: [],
    registryAccounts: [],
    ...overrides,
  } as Invitation;
}

beforeEach(() => saveInvitationMock.mockReset());

describe("useInvitationTemplates", () => {
  it("falls back to app defaults when the invitation has no saved templates", () => {
    const { result } = renderHook(() => useInvitationTemplates(makeInv(), vi.fn()));
    expect(result.current.templates).toEqual({
      waTemplate: DEFAULT_WA_TEMPLATE,
      nudgeTemplate: DEFAULT_NUDGE_TEMPLATE,
      infoTemplate: DEFAULT_INFO_TEMPLATE,
    });
  });

  it("uses the invitation's saved templates when present", () => {
    const inv = makeInv({ waTemplate: "custom wa", nudgeTemplate: "custom nudge" });
    const { result } = renderHook(() => useInvitationTemplates(inv, vi.fn()));
    expect(result.current.templates.waTemplate).toBe("custom wa");
    expect(result.current.templates.nudgeTemplate).toBe("custom nudge");
    expect(result.current.templates.infoTemplate).toBe(DEFAULT_INFO_TEMPLATE);
  });

  it("persists a template change via saveInvitation and updates the invitation", async () => {
    const inv = makeInv();
    const setInv = vi.fn();
    saveInvitationMock.mockResolvedValue({ ...inv, waTemplate: "novo texto" });
    const { result } = renderHook(() => useInvitationTemplates(inv, setInv));

    let ok = false;
    await act(async () => {
      ok = await result.current.saveTemplates({ waTemplate: "novo texto" });
    });

    expect(ok).toBe(true);
    expect(saveInvitationMock).toHaveBeenCalledWith(expect.objectContaining({ id: "inv1", waTemplate: "novo texto" }));
    expect(setInv).toHaveBeenCalledWith(expect.objectContaining({ waTemplate: "novo texto" }));
  });

  it("returns false and doesn't call setInv when the save fails", async () => {
    const inv = makeInv();
    const setInv = vi.fn();
    saveInvitationMock.mockResolvedValue(null);
    const { result } = renderHook(() => useInvitationTemplates(inv, setInv));

    let ok = true;
    await act(async () => {
      ok = await result.current.saveTemplates({ waTemplate: "novo" });
    });

    expect(ok).toBe(false);
    expect(setInv).not.toHaveBeenCalled();
  });

  it("no-ops when there is no invitation yet", async () => {
    const setInv = vi.fn();
    const { result } = renderHook(() => useInvitationTemplates(null, setInv));
    let ok = true;
    await act(async () => {
      ok = await result.current.saveTemplates({ waTemplate: "x" });
    });
    expect(ok).toBe(false);
    expect(saveInvitationMock).not.toHaveBeenCalled();
  });
});
