import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { FormEvent } from "react";

vi.mock("@/lib/users", () => ({ sendResetOtp: vi.fn(), resetPassword: vi.fn() }));

import { sendResetOtp, resetPassword } from "@/lib/users";
import { usePasswordReset } from "./usePasswordReset";

const sendMock = vi.mocked(sendResetOtp);
const resetMock = vi.mocked(resetPassword);
const event = { preventDefault: vi.fn() } as unknown as FormEvent;

function setup() {
  const onSignedIn = vi.fn();
  const { result } = renderHook(() => usePasswordReset({ phone: "841234567", onSignedIn }));
  return { result, onSignedIn };
}

/** Past the phone step, with the code typed in. */
async function atPasswordStep(result: ReturnType<typeof setup>["result"]) {
  sendMock.mockResolvedValue({ success: true, maskedEmail: "a***@x.com" });
  await act(() => result.current.sendCode(event));
  act(() => result.current.setOtp("123456"));
  act(() => result.current.verifyCode(event));
}

beforeEach(() => {
  sendMock.mockReset();
  resetMock.mockReset();
});

describe("usePasswordReset", () => {
  it("sends the code and moves on, showing where it went", async () => {
    sendMock.mockResolvedValue({ success: true, maskedEmail: "a***@x.com" });
    const { result } = setup();
    await act(() => result.current.sendCode(event));
    expect(sendMock).toHaveBeenCalledWith("841234567");
    expect(result.current.step).toBe("otp");
    expect(result.current.maskedEmail).toBe("a***@x.com");
  });

  it("stays on the phone step on an error, keeping the server's wait for the resend", async () => {
    sendMock.mockResolvedValue({ error: "Aguarde", waitSeconds: 42 });
    const { result } = setup();
    await act(() => result.current.sendCode(event));
    expect(result.current.step).toBe("phone");
    expect(result.current.error).toBe("Aguarde");
    expect(result.current.initialWait).toBe(42);
  });

  it("asks for all 6 digits before the password step", async () => {
    sendMock.mockResolvedValue({ success: true });
    const { result } = setup();
    await act(() => result.current.sendCode(event));
    act(() => result.current.setOtp("123"));
    act(() => result.current.verifyCode(event));
    expect(result.current.step).toBe("otp");
    expect(result.current.error).toBe("Introduza os 6 dígitos do código.");
  });

  it("rejects a new password under 6 characters without calling the server", async () => {
    const { result } = setup();
    await atPasswordStep(result);
    act(() => result.current.setNewPassword("  abc  "));
    await act(() => result.current.confirm(event));
    expect(resetMock).not.toHaveBeenCalled();
    expect(result.current.error).toBe("A nova palavra-passe deve ter pelo menos 6 caracteres.");
  });

  it("resets the password and signs in", async () => {
    resetMock.mockResolvedValue({ user: { id: "u1" } as never });
    const { result, onSignedIn } = setup();
    await atPasswordStep(result);
    act(() => result.current.setNewPassword("segredo1"));
    await act(() => result.current.confirm(event));
    expect(resetMock).toHaveBeenCalledWith("841234567", "123456", "segredo1");
    expect(onSignedIn).toHaveBeenCalled();
  });

  it("starts over after too many wrong codes", async () => {
    resetMock.mockResolvedValue({ error: "Bloqueado", lockedMinutes: 15 });
    const { result, onSignedIn } = setup();
    await atPasswordStep(result);
    act(() => result.current.setNewPassword("segredo1"));
    await act(() => result.current.confirm(event));
    expect(result.current.step).toBe("phone");
    expect(result.current.otp).toBe("");
    expect(result.current.error).toBe("Bloqueado");
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("resend returns the server's wait, or shows its error", async () => {
    const { result } = setup();
    let wait: number | null = null;
    sendMock.mockResolvedValue({ waitSeconds: 30 });
    await act(async () => { wait = await result.current.resend(); });
    expect(wait).toBe(30);

    sendMock.mockResolvedValue({ error: "Falhou" });
    await act(async () => { wait = await result.current.resend(); });
    expect(wait).toBeNull();
    expect(result.current.error).toBe("Falhou");
  });

  it("'Alterar número' goes back to the phone step and forgets the code", async () => {
    sendMock.mockResolvedValue({ success: true, maskedEmail: "a***@x.com" });
    const { result } = setup();
    await act(() => result.current.sendCode(event));
    act(() => result.current.setOtp("123456"));
    act(() => result.current.changeNumber());
    expect(result.current.step).toBe("phone");
    expect(result.current.otp).toBe("");
    expect(result.current.maskedEmail).toBe("");
  });
});
