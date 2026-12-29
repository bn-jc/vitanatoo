import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

const pushMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => searchParams,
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
  searchParams = new URLSearchParams();
  getCurrentUserMock.mockReset().mockResolvedValue({ id: "u1", phone: "841234567", name: "Casal" } as never);
});

describe("<NewInvitationPage />", () => {
  it("redirects to /login when there's no logged-in user", async () => {
    getCurrentUserMock.mockResolvedValue(null);
    render(<NewInvitationPage />);
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login?next=%2Fdashboard%2Fnew"));
  });

  it("keeps a ?template= preselection through the login redirect", async () => {
    getCurrentUserMock.mockResolvedValue(null);
    searchParams = new URLSearchParams("template=onyx");
    render(<NewInvitationPage />);
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login?next=%2Fdashboard%2Fnew%3Ftemplate%3Donyx"));
  });

  it("renders the creation wizard for a logged-in owner, with no invitation-count gate", async () => {
    render(<NewInvitationPage />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "O que vai celebrar?" })).toBeInTheDocument());
    expect(pushMock).not.toHaveBeenCalled();
  });
});
