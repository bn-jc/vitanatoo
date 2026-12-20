import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const pushMock = vi.fn();
// One router object, as Next gives: a new one per render would re-run the
// page's effect on every render.
const router = { push: pushMock };
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => searchParams,
}));

vi.mock("@/components/ui/Toast", () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn(), info: vi.fn(), toast: vi.fn() }),
}));

vi.mock("@/lib/users", () => ({ getCurrentUser: vi.fn() }));

vi.mock("@/lib/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/invitations")>();
  return { ...actual, getInvitations: vi.fn(), createInvitation: vi.fn() };
});

import { getCurrentUser } from "@/lib/users";
import { getInvitations, createInvitation } from "@/lib/invitations";
import OnboardingPage from "./page";

const getCurrentUserMock = vi.mocked(getCurrentUser);
const getInvitationsMock = vi.mocked(getInvitations);
const createInvitationMock = vi.mocked(createInvitation);

const NEAR_FUTURE_DATE = "2030-12-31";

beforeEach(() => {
  searchParams = new URLSearchParams();
  pushMock.mockReset();
  getCurrentUserMock.mockReset().mockResolvedValue({ id: "u1", phone: "841234567", name: "Casal" } as never);
  getInvitationsMock.mockReset().mockResolvedValue([]);
  createInvitationMock.mockReset();
});

async function fillCoupleStep(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByPlaceholderText("Ex: Maria"), "Sofia");
  await user.type(screen.getByPlaceholderText("Ex: João"), "Marco");
  const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
  fireEvent.change(dateInput, { target: { value: NEAR_FUTURE_DATE } });
}

describe("<OnboardingPage />", () => {
  it("redirects to /login when there's no logged-in user", async () => {
    getCurrentUserMock.mockResolvedValue(null);
    render(<OnboardingPage />);
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/login"));
  });

  it("redirects to the dashboard list when an invitation already exists — onboarding is install-time only", async () => {
    getInvitationsMock.mockResolvedValue([{ id: "inv1" } as never]);
    render(<OnboardingPage />);
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard"));
  });

  it("starts on the couple step, showing 2 total steps", async () => {
    render(<OnboardingPage />);
    await waitFor(() => expect(screen.getByText("Quem vai casar? 💍")).toBeInTheDocument());
    expect(screen.getByText("Passo 1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Sobre o Casal")).toBeInTheDocument();
  });

  it("disables Próximo until bride/groom names and a date are filled in", async () => {
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));
    expect(screen.getByRole("button", { name: /Próximo/ })).toBeDisabled();
  });

  it("advances to the visual step once the couple step is complete, carrying the entered names/date into the live preview", async () => {
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));

    await fillCoupleStep(user);
    expect(screen.getByRole("button", { name: /Próximo/ })).not.toBeDisabled();
    await user.click(screen.getByRole("button", { name: /Próximo/ }));

    expect(screen.getByText("O Visual do Convite 🎨")).toBeInTheDocument();
    expect(screen.getByText("Passo 2 de 2")).toBeInTheDocument();
    expect(screen.getByText("Visual do Convite")).toBeInTheDocument();
    expect(screen.getByText("Sofia & Marco")).toBeInTheDocument();
    const expectedDate = new Date(`${NEAR_FUTURE_DATE}T00:00:00`).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" });
    expect(screen.getByText(new RegExp(expectedDate, "i"))).toBeInTheDocument();
  });

  it("returns to the couple step, with previously entered values preserved, when Voltar is clicked", async () => {
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));
    await fillCoupleStep(user);
    await user.click(screen.getByRole("button", { name: /Próximo/ }));

    await user.click(screen.getByRole("button", { name: /Voltar/ }));
    expect(screen.getByText("Quem vai casar? 💍")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Ex: Maria")).toHaveValue("Sofia");
    expect(screen.getByPlaceholderText("Ex: João")).toHaveValue("Marco");
  });

  it("toggles the collapsible parent-name fields", async () => {
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));

    expect(screen.queryByPlaceholderText("Ex: Maria Silva")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Adicionar família/ }));
    expect(screen.getByPlaceholderText("Ex: Maria Silva")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ocultar nomes da família/ }));
    expect(screen.queryByPlaceholderText("Ex: Maria Silva")).not.toBeInTheDocument();
  });

  it("creates the invitation and redirects to its dashboard when 'Criar Convite' is clicked", async () => {
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));
    await fillCoupleStep(user);
    await user.click(screen.getByRole("button", { name: /Próximo/ }));

    await user.click(screen.getByRole("button", { name: /Criar Convite/ }));

    await waitFor(() => expect(createInvitationMock).toHaveBeenCalled());
    const payload = createInvitationMock.mock.calls[0][0];
    expect(payload.brideName).toBe("Sofia");
    expect(payload.groomName).toBe("Marco");
    expect(payload.title).toBe("Marco & Sofia");
    expect(payload.templateId).toBe("onyx");
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard/inv-new?created=true"));
  });

  it("allows skipping photos/music via 'Adicionar depois' on the visual step", async () => {
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));
    await fillCoupleStep(user);
    await user.click(screen.getByRole("button", { name: /Próximo/ }));

    await user.click(screen.getByRole("button", { name: /Adicionar depois/ }));

    await waitFor(() => expect(createInvitationMock).toHaveBeenCalled());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard/inv-new?created=true"));
  });

  it("starts on the template picked in the /templates gallery (?template=)", async () => {
    searchParams = new URLSearchParams({ template: "bazaruto" });
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    const user = userEvent.setup();
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));
    await fillCoupleStep(user);
    await user.click(screen.getByRole("button", { name: /Próximo/ }));
    await user.click(screen.getByRole("button", { name: /Criar Convite/ }));

    await waitFor(() => expect(createInvitationMock).toHaveBeenCalled());
    expect(createInvitationMock.mock.calls[0][0].templateId).toBe("bazaruto");
  });

  it("prefills bride/groom/date from query params", async () => {
    searchParams = new URLSearchParams({ bride: "Ana", groom: "Bruno", date: "2030-06-15" });
    render(<OnboardingPage />);
    await waitFor(() => screen.getByText("Quem vai casar? 💍"));
    expect(screen.getByPlaceholderText("Ex: Maria")).toHaveValue("Ana");
    expect(screen.getByPlaceholderText("Ex: João")).toHaveValue("Bruno");
  });
});
