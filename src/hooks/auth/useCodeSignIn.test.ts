import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCodeSignIn } from "./useCodeSignIn";

const fetchMock = vi.fn();
const reply = (status: number, data: unknown = {}) => ({ ok: status < 400, status, json: async () => data });

beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset().mockResolvedValue(reply(200))));
afterEach(() => vi.unstubAllGlobals());

it("goes ahead on the sixth digit, once, and clears a wrong code", async () => {
  const onSignedIn = vi.fn();
  const { result } = renderHook(() => useCodeSignIn({ phone: "841234567", onSignedIn }));
  await act(async () => { await result.current.setCode("12345"); });
  expect(fetchMock).not.toHaveBeenCalled();
  fetchMock.mockResolvedValueOnce(reply(400, { error: "Código incorreto." }));
  await act(async () => { await result.current.setCode("123456"); });
  expect(result.current).toMatchObject({ code: "", error: "Código incorreto.", loading: false });
  await act(async () => { await Promise.all([result.current.setCode("654321"), result.current.verify()]); });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(onSignedIn).toHaveBeenCalledTimes(1);
});
