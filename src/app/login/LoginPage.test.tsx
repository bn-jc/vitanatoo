import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const push = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("@/lib/users", () => ({ authenticate: vi.fn(), sendResetOtp: vi.fn(), resetPassword: vi.fn() }));

import { authenticate, sendResetOtp } from "@/lib/users";
import LoginPage from "./LoginPage";

beforeEach(() => {
  push.mockReset();
  search = "";
  vi.mocked(authenticate).mockReset();
  vi.mocked(sendResetOtp).mockReset();
});

const phoneInput = () => screen.getByPlaceholderText("84 000 0000");

describe("login page", () => {
  it("logs in and follows ?next= on this site", async () => {
    search = "next=/dashboard/new";
    vi.mocked(authenticate).mockResolvedValue({ user: { id: "u1" } as never });
    render(<LoginPage />);
    fireEvent.change(phoneInput(), { target: { value: "841234567" } });
    fireEvent.change(screen.getByPlaceholderText("Introduza a sua senha"), { target: { value: "segredo" } });
    fireEvent.click(screen.getByRole("button", { name: /Entrar/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/new"));
  });

  it("never follows ?next= off the site", async () => {
    search = "next=" + encodeURIComponent("/\\evil.com");
    vi.mocked(authenticate).mockResolvedValue({ user: { id: "u1" } as never });
    render(<LoginPage />);
    fireEvent.change(phoneInput(), { target: { value: "841234567" } });
    fireEvent.change(screen.getByPlaceholderText("Introduza a sua senha"), { target: { value: "segredo" } });
    fireEvent.click(screen.getByRole("button", { name: /Entrar/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
  });

  it("'Esqueceu-se?' opens the reset with the number already typed, and back again", async () => {
    vi.mocked(sendResetOtp).mockResolvedValue({ success: true, maskedEmail: "a***@x.com" });
    render(<LoginPage />);
    fireEvent.change(phoneInput(), { target: { value: "841234567" } });
    fireEvent.click(screen.getByRole("button", { name: "Esqueceu-se?" }));

    expect(screen.getByRole("heading", { name: "Redefinir Palavra-passe" })).toBeTruthy();
    expect((phoneInput() as HTMLInputElement).value).toBe("841234567");

    fireEvent.click(screen.getByRole("button", { name: /Enviar Código/ }));
    expect(await screen.findByText("Introduza o código enviado para a***@x.com.")).toBeTruthy();
    expect(sendResetOtp).toHaveBeenCalledWith("841234567");

    fireEvent.click(screen.getByRole("button", { name: /Alterar número/ }));
    fireEvent.click(screen.getByRole("button", { name: /Voltar ao Login/ }));
    expect(screen.getByRole("heading", { name: "Bem-vindo de volta" })).toBeTruthy();
    expect((phoneInput() as HTMLInputElement).value).toBe("841234567");
  });
});
