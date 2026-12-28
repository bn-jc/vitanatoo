import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSignup } from "./useSignup";

const details = { name: "Luísa Chambule", phone: "841234567", email: "luisa@exemplo.com", handle: "luisa" };
const KEY = "vitana.signupDraft";
const fetchMock = vi.fn();
const reply = (ok: boolean, data: unknown = {}) => ({ ok, status: ok ? 200 : 400, json: async () => data });

const open = () => {
  const onSignedUp = vi.fn();
  return { onSignedUp, ...renderHook(() => useSignup({ onSignedUp })) };
};
type Opened = ReturnType<typeof open>;
const fill = ({ result }: Opened) =>
  act(() => { for (const [k, v] of Object.entries(details)) result.current.set(k as keyof typeof details, v); });

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  fetchMock.mockReset().mockResolvedValue(reply(true));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useSignup's draft", () => {
  it("fills the form in again after leaving", () => {
    const first = open();
    fill(first);
    first.unmount();
    const { result } = open();
    expect(result.current.details).toEqual(details);
    expect(result.current.step).toBe("details");
  });

  it("comes back to the code step while the code is valid, and signs up from there", async () => {
    const first = open();
    fill(first);
    await act(() => first.result.current.sendCode());
    first.unmount();
    vi.advanceTimersByTime(60_000);

    const { result, onSignedUp } = open();
    expect(result.current.step).toBe("code");
    act(() => result.current.setCode("123456"));
    await act(() => result.current.verify());
    expect(JSON.parse(fetchMock.mock.lastCall![1].body)).toEqual({ ...details, code: "123456" });
    expect(onSignedUp).toHaveBeenCalled();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("goes back to the filled-in form once the code has expired", async () => {
    const first = open();
    fill(first);
    await act(() => first.result.current.sendCode());
    first.unmount();
    vi.advanceTimersByTime(5 * 60_000);
    const { result } = open();
    expect(result.current.step).toBe("details");
    expect(result.current.details).toEqual(details);
  });

  it("stays on the form after «Corrigir dados»", async () => {
    const first = open();
    fill(first);
    await act(() => first.result.current.sendCode());
    act(() => first.result.current.back());
    first.unmount();
    expect(open().result.current.step).toBe("details");
  });

  it("never keeps the code", async () => {
    const first = open();
    fill(first);
    await act(() => first.result.current.sendCode());
    act(() => first.result.current.setCode("987654"));
    expect(localStorage.getItem(KEY)).not.toContain("987654");
  });

  it("forgets everything after an hour, and ignores a broken draft", () => {
    const first = open();
    fill(first);
    first.unmount();
    vi.advanceTimersByTime(60 * 60_000 + 1);
    const later = open();
    expect(later.result.current.details.name).toBe("");
    expect(localStorage.getItem(KEY)).toBeNull();
    later.unmount();
    localStorage.setItem(KEY, "{");
    expect(open().result.current.details.name).toBe("");
  });
});
