import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const router = { push: vi.fn() };
const successMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => ({ id: "inv1" }) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: successMock, error: vi.fn(), info: vi.fn(), toast: vi.fn() }) }));
vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));
vi.mock("@/lib/users", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/invitations", () => ({
  getInvitation: vi.fn(),
  getMessages: vi.fn(),
  updateMessage: vi.fn(),
  deleteMessage: vi.fn(),
  approveMessages: vi.fn(),
}));

import { getCurrentUser } from "@/lib/users";
import { getInvitation, getMessages, approveMessages } from "@/lib/invitations";
import MuralPage from "./page";

const msg = (id: string, author: string, approved: boolean) => ({ id, author, content: `Parabéns de ${author}`, approved, invitationId: "inv1", createdAt: "2026-10-01T10:00:00Z" });

beforeEach(() => {
  successMock.mockReset();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "u1" } as never);
  vi.mocked(getInvitation).mockResolvedValue({ id: "inv1", userId: "u1", slug: "s", groomName: "João", brideName: "Ana" } as never);
  vi.mocked(approveMessages).mockReset();
});

describe("Mural page", () => {
  it("opens on the messages waiting for approval, and approves them all in one go", async () => {
    vi.mocked(getMessages).mockResolvedValue([msg("1", "Rui", false), msg("2", "Célia", false), msg("3", "Tomás", true)] as never);
    vi.mocked(approveMessages).mockResolvedValue(2);
    const user = userEvent.setup();
    render(<MuralPage />);

    expect(await screen.findByRole("button", { name: /Por aprovar 2/, pressed: true })).toBeInTheDocument();
    expect(screen.getByText("Rui")).toBeInTheDocument();
    expect(screen.queryByText("Tomás")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Aprovar todas (2)" }));
    expect(approveMessages).toHaveBeenCalledWith("inv1", ["1", "2"]);
    await waitFor(() => expect(successMock).toHaveBeenCalledWith("2 mensagens aprovadas — já aparecem no convite."));
    expect(screen.queryByRole("button", { name: /Aprovar todas/ })).not.toBeInTheDocument();
    expect(screen.getByText("Tomás")).toBeInTheDocument();
  });

  it("opens on all messages when none is waiting", async () => {
    vi.mocked(getMessages).mockResolvedValue([msg("3", "Tomás", true)] as never);
    render(<MuralPage />);
    expect(await screen.findByRole("button", { name: /Todas 1/, pressed: true })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Aprovar todas/ })).not.toBeInTheDocument();
  });

  it("labels each message of a shared mural with the invitation it was written on", async () => {
    vi.mocked(getMessages).mockResolvedValue([
      { ...msg("1", "Rui", true), invitationTitle: "Sábado" },
      { ...msg("2", "Célia", true), invitationId: "inv2", invitationTitle: "Domingo" },
    ] as never);
    render(<MuralPage />);
    expect(await screen.findByText(/Este mural é partilhado: mostra as mensagens de Sábado e Domingo\./)).toBeInTheDocument();
    expect(screen.getByText("Domingo")).toBeInTheDocument();
    expect(screen.getByText("Sábado")).toBeInTheDocument();
  });
});
