import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { FormEvent } from "react";

vi.mock("@/lib/users", () => ({ authenticate: vi.fn() }));

import { authenticate } from "@/lib/users";
import { useSignIn } from "./useSignIn";

const authMock = vi.mocked(authenticate);
const event = { preventDefault: vi.fn() } as unknown as FormEvent;

function setup() {
  const onSignedIn = vi.fn();
  const { result } = renderHook(() => useSignIn({ phone: "841234567", onSignedIn }));
  return { result, onSignedIn };
}

beforeEach(() => authMock.mockReset());

describe("useSignIn", () => {
  it("logs in with the phone and password", async () => {
    authMock.mockResolvedValue({ user: { id: "u1" } as never });
    const { result, onSignedIn } = setup();
    act(() => result.current.setPassword("segredo"));
    await act(() => result.current.submit(event));
    expect(authMock).toHaveBeenCalledWith("841234567", "segredo");
    expect(onSignedIn).toHaveBeenCalled();
    expect(result.current.error).toBeNull();
  });

  it("says when the number isn't registered", async () => {
    authMock.mockResolvedValue({ notFound: true });
    const { result, onSignedIn } = setup();
    await act(() => result.current.submit(event));
    expect(result.current.error).toBe("Número não registado.");
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("shows the server's error, or a network one", async () => {
    authMock.mockResolvedValue({ error: "Palavra-passe incorreta." });
    const { result } = setup();
    await act(() => result.current.submit(event));
    expect(result.current.error).toBe("Palavra-passe incorreta.");

    authMock.mockRejectedValue("offline");
    await act(() => result.current.submit(event));
    expect(result.current.error).toBe("Ocorreu um erro de rede.");
    expect(result.current.loading).toBe(false);
  });
});
