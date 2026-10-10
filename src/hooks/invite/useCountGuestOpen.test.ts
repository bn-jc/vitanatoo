import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useCountGuestOpen } from "./useCountGuestOpen";

const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));

beforeEach(() => {
  sessionStorage.clear();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("useCountGuestOpen", () => {
  it("counts the guest's visit once per tab session", () => {
    renderHook(() => useCountGuestOpen("g1", false));
    expect(fetchMock).toHaveBeenCalledWith("/api/guests/g1/opened", { method: "POST", keepalive: true });
    renderHook(() => useCountGuestOpen("g1", false)); // a reload
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("counts each guest separately", () => {
    renderHook(() => useCountGuestOpen("g1", false));
    renderHook(() => useCountGuestOpen("g2", false));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("doesn't count the owner or the preview link", () => {
    renderHook(() => useCountGuestOpen("g1", true));
    renderHook(() => useCountGuestOpen(undefined, false));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
