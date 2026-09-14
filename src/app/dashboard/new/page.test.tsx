import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/ui/Toast", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), toast: vi.fn() }),
}));

vi.mock("@/lib/users", () => ({ getCurrentUser: vi.fn() }));

import { getCurrentUser } from "@/lib/users";
import NewInvitationPage from "./page";

const getCurrentUserMock = vi.mocked(getCurrentUser);

beforeEach(() => {
  pushMock.mockReset();
  getCurrentUserMock.mockReset().mockResolvedValue({ id: "u1", phone: "841234567", name: "Casal" } as never);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ templates: [] }) }));
});

describe("<NewInvitationPage />", () => {
  it("redirects to /login when there's no logged-in user", async () => {
    getCurrentUserMock.mockResolvedValue(null);
    render(<NewInvitationPage />);
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
  });

  it("renders the creation wizard for a logged-in owner, with no invitation-count gate", async () => {
    render(<NewInvitationPage />);
    await waitFor(() => expect(screen.getByText("Quem vai casar? 💍")).toBeInTheDocument());
    expect(pushMock).not.toHaveBeenCalled();
  });
});
