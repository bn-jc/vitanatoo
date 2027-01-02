import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

const { problem, onboarding } = vi.hoisted(() => ({ problem: vi.fn(), onboarding: vi.fn() }));
vi.mock("@/lib/posthog-client", () => ({ trackSignupProblem: problem, trackOnboarding: onboarding }));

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
  problem.mockReset();
  onboarding.mockReset();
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
    // The sixth digit is enough.
    act(() => void result.current.setCode("12345"));
    expect(onSignedUp).not.toHaveBeenCalled();
    await act(async () => { await result.current.setCode("123456"); });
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

  it("goes back to typing the code already sent, asked for again too soon with the same number", async () => {
    const opened = open();
    const { result } = opened;
    fill(opened);
    await act(() => result.current.sendCode());
    act(() => result.current.back());
    vi.advanceTimersByTime(21_000);
    fetchMock.mockResolvedValueOnce({ ...reply(false, { error: "Aguarde 39 segundo(s)…", waitSeconds: 39 }), status: 429 });
    await act(() => result.current.sendCode());
    expect(result.current).toMatchObject({ step: "code", error: null, resendWait: 39 });
    expect(problem).not.toHaveBeenCalled();
    expect(onboarding.mock.calls).toEqual([["code_sent"]]);
    // Kept only for as long as that code works, counted from when it was sent.
    opened.unmount();
    vi.advanceTimersByTime(5 * 60_000 - 21_000);
    expect(open().result.current.step).toBe("details");
  });

  it("still says so when there were too many requests and no code to type", async () => {
    const opened = open();
    fill(opened);
    fetchMock.mockResolvedValueOnce({ ...reply(false, { error: "Demasiados pedidos." }), status: 429 });
    await act(() => opened.result.current.sendCode());
    expect(opened.result.current).toMatchObject({ step: "details", error: "Demasiados pedidos." });
  });

  it("keeps a code we couldn't check, to try again", async () => {
    const opened = open();
    fill(opened);
    await act(() => opened.result.current.sendCode());
    fetchMock.mockResolvedValueOnce({ ...reply(false, {}), status: 500 });
    await act(async () => { await opened.result.current.setCode("123456"); });
    expect(opened.result.current.code).toBe("123456");
    await act(async () => { await opened.result.current.verify(); });
    expect(opened.onSignedUp).toHaveBeenCalled();
  });

  it("asks for no link name when it's the check that failed", async () => {
    const opened = open();
    act(() => { for (const k of ["name", "phone", "email"] as const) opened.result.current.set(k, details[k]); });
    fetchMock.mockResolvedValueOnce({ ...reply(false, { error: "Demasiados pedidos." }), status: 429 });
    await act(() => opened.result.current.sendCode());
    expect(opened.result.current).toMatchObject({ error: "Demasiados pedidos.", problems: {} });
  });

  it("never keeps the code", async () => {
    const first = open();
    fill(first);
    await act(() => first.result.current.sendCode());
    // Not even while it couldn't be checked.
    fetchMock.mockResolvedValueOnce({ ...reply(false), status: 500 });
    await act(async () => { await first.result.current.setCode("987654"); });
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

describe("useSignup's statistics", () => {
  it("says once why someone is stuck on a field, without ever tapping the button", async () => {
    const { result } = open();
    act(() => result.current.set("phone", "+27821234567"));
    expect(problem).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(2000));
    act(() => result.current.set("phone", "+27821234568"));
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(problem.mock.calls).toEqual([["phone", "other_country", "typing"]]);
  });

  it("says what the button found missing, and nothing once it's all right", async () => {
    const opened = open();
    await act(() => opened.result.current.sendCode());
    expect(problem.mock.calls).toEqual([["name", "missing", "submit"], ["phone", "missing", "submit"], ["email", "missing", "submit"]]);
    problem.mockReset();
    fill(opened);
    await act(() => opened.result.current.sendCode());
    expect(problem).not.toHaveBeenCalled();
    expect(onboarding).toHaveBeenCalledWith("code_sent");
  });

  it("tells a number with an account, a code that couldn't be sent and a wrong code apart", async () => {
    const opened = open();
    fill(opened);
    fetchMock.mockResolvedValueOnce(reply(false, { problems: { phone: "Este número já tem conta. Entre com ele." } }));
    await act(() => opened.result.current.sendCode());
    fetchMock.mockResolvedValueOnce({ ...reply(false, { error: "x" }), status: 502 });
    await act(() => opened.result.current.sendCode());
    await act(() => opened.result.current.sendCode());
    fetchMock.mockResolvedValueOnce(reply(false, { error: "Código incorreto." }));
    await act(async () => { await opened.result.current.setCode("123456"); });
    expect(opened.result.current).toMatchObject({ error: "Código incorreto.", code: "" });
    expect(problem.mock.calls).toEqual([["phone", "taken", "submit"], ["code", "send_failed", "submit"], ["code", "wrong_or_expired", "code"]]);
    expect(JSON.stringify(problem.mock.calls)).not.toMatch(/\d{3}/);
  });
});
