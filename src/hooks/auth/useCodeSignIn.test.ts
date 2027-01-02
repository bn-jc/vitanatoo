import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCodeSignIn } from "./useCodeSignIn";

const fetchMock = vi.fn();
const reply = (status: number, data: unknown = {}) => ({ ok: status < 400, status, json: async () => data });

beforeEach(() => localStorage.clear());
beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset().mockResolvedValue(reply(200))));
afterEach(() => vi.unstubAllGlobals());

it("goes ahead on the sixth digit, once, and clears a wrong code", async () => {
  const onSignedIn = vi.fn();
  const { result } = renderHook(() => useCodeSignIn({ phone: "841234567", setPhone: vi.fn(), onSignedIn }));
  await act(async () => { await result.current.setCode("12345"); });
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockResolvedValueOnce(reply(400, { error: "Código incorreto." }));
  await act(async () => { await result.current.setCode("123456"); });
  expect(result.current).toMatchObject({ code: "", error: "Código incorreto.", loading: false });
  await act(async () => { await Promise.all([result.current.setCode("654321"), result.current.verify()]); });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(onSignedIn).toHaveBeenCalledTimes(1);
});

it("comes back to the code step after a reload, while the code works, and not once in or after changing the number", async () => {
  const open = (phone = "") => {
    const setPhone = vi.fn();
    return { setPhone, ...renderHook(() => useCodeSignIn({ phone, setPhone, onSignedIn: vi.fn() })) };
  };
  const event = { preventDefault: () => {} } as never;
  const first = open("841234567");
  await act(() => first.result.current.sendCode(event));
  first.unmount();
  const back = open();
  expect(back.result.current.step).toBe("code");
  expect(back.setPhone).toHaveBeenCalledWith("841234567");
  act(() => back.result.current.changeNumber());
  expect(open().result.current.step).toBe("phone");

  await act(() => first.result.current.sendCode(event));
  const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5 * 60_000);
  expect(open().result.current.step).toBe("phone");
  now.mockRestore();

  const again = open("841234567");
  await act(() => again.result.current.sendCode(event));
  await act(async () => { await again.result.current.setCode("123456"); });
  expect(open().result.current.step).toBe("phone");
});

it("says what's wrong with a number without asking the server", async () => {
  const { result } = renderHook(() => useCodeSignIn({ phone: "84 123 45", setPhone: vi.fn(), onSignedIn: vi.fn() }));
  await act(() => result.current.sendCode({ preventDefault: () => {} } as never));
  expect(result.current).toMatchObject({ step: "phone", phoneProblem: "Faltam 2 dígitos. São 9, como em 84 123 4567." });
  expect(fetchMock).not.toHaveBeenCalled();
});
