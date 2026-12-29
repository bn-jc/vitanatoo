import { describe, it, expect, beforeEach, vi } from "vitest";
import { cleanup, render, screen, waitFor, fireEvent } from "@testing-library/react";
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
import { getTemplate } from "@/lib/templates";
import OnboardingPage from "./page";

const getCurrentUserMock = vi.mocked(getCurrentUser);
const getInvitationsMock = vi.mocked(getInvitations);
const createInvitationMock = vi.mocked(createInvitation);

const NEAR_FUTURE_DATE = "2030-12-31";

beforeEach(() => {
  searchParams = new URLSearchParams();
  window.history.replaceState(null, "", "/onboarding");
  window.scrollTo = vi.fn() as never;
  pushMock.mockReset();
  getCurrentUserMock.mockReset().mockResolvedValue({ id: "u1", phone: "841234567", name: "Casal" } as never);
  getInvitationsMock.mockReset().mockResolvedValue([]);
  createInvitationMock.mockReset();
});

const next = () => screen.getByRole("button", { name: /Escolher o modelo/ });
const create = () => screen.getByRole("button", { name: "Criar convite" });

async function open() {
  render(<OnboardingPage />);
  await screen.findByRole("heading", { name: "O que vai celebrar?" });
  return userEvent.setup();
}

async function fillWedding(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nome da noiva"), "Sofia");
  await user.type(screen.getByLabelText("Nome do noivo"), "Marco");
  fireEvent.change(screen.getByLabelText("Data do casamento"), { target: { value: NEAR_FUTURE_DATE } });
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

  it("says what's missing when they try to go on, and goes to the first", async () => {
    const user = await open();
    await user.click(next());
    expect(screen.getByText("Escreva o nome da noiva.")).toBeInTheDocument();
    expect(screen.getByText("Escolha a data do casamento.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome da noiva")).toHaveFocus();
    expect(screen.queryByRole("heading", { name: "Escolha o modelo" })).not.toBeInTheDocument();
  });

  it("keeps what was typed, and the step, when the phone reloads the page", async () => {
    const user = await open();
    await fillWedding(user);
    await user.click(next());
    const kept = sessionStorage.getItem("vitana.newInvitationDraft")!;
    cleanup(); // leaving the wizard forgets it
    expect(sessionStorage.getItem("vitana.newInvitationDraft")).toBeNull();
    sessionStorage.setItem("vitana.newInvitationDraft", kept); // a reload doesn't
    render(<OnboardingPage />);
    await screen.findByRole("heading", { name: "Escolha o modelo" });
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    await user.click(create());
    expect(createInvitationMock).toHaveBeenCalledWith(expect.objectContaining({ brideName: "Sofia", groomName: "Marco" }));
  });

  it("creates a wedding from names and date alone, on the template already chosen", async () => {
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    const user = await open();
    await fillWedding(user);
    await user.click(next());
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    await user.click(create());
    await waitFor(() => expect(pushMock).toHaveBeenCalledWith("/dashboard/inv-new?created=true"));
    expect(createInvitationMock.mock.calls[0][0]).toMatchObject({ title: "Marco & Sofia", brideName: "Sofia", groomName: "Marco", templateId: "marfim", eventDate: NEAR_FUTURE_DATE, splashImage: "", galleryImages: [] });
  });

  it("creates a birthday, asking for ela or ele but not needing an age", async () => {
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    const user = await open();
    await user.click(screen.getByRole("radio", { name: "Aniversário" }));
    await user.type(screen.getByLabelText("Quem faz anos?"), "Ayla");
    fireEvent.change(screen.getByLabelText("Data da festa"), { target: { value: NEAR_FUTURE_DATE } });
    await user.click(next());
    expect(screen.getByText("Escolha uma das duas.")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Ela" }));
    await user.click(next());
    await user.click(create());
    await waitFor(() => expect(createInvitationMock).toHaveBeenCalled());
    expect(createInvitationMock.mock.calls[0][0]).toMatchObject({ type: "birthday", honoreeName: "Ayla", honoreePronoun: "ela", honoreeAge: null, templateId: "noite-de-festa", rsvpDeadlineDate: "2030-12-30" });
  });

  it("Voltar keeps what was typed", async () => {
    const user = await open();
    await fillWedding(user);
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.getByLabelText("Nome da noiva")).toHaveValue("Sofia");
  });

  it("offers every template behind 'Ver todos'", async () => {
    Element.prototype.scrollIntoView = vi.fn(); // jsdom has none
    createInvitationMock.mockResolvedValue({ id: "inv-new" } as never);
    const user = await open();
    await fillWedding(user);
    await user.click(next());
    await user.click(screen.getByRole("button", { name: /Ver todos/ }));
    await user.click(screen.getByRole("radio", { name: "Revista" }));
    await user.click(create());
    await waitFor(() => expect(createInvitationMock.mock.calls[0]?.[0].templateId).toBe("revista"));
  });

  it("stays on the page to try again when creating fails", async () => {
    createInvitationMock.mockResolvedValue(null as never);
    const user = await open();
    await fillWedding(user);
    await user.click(next());
    await user.click(create());
    await waitFor(() => expect(create()).toBeEnabled());
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("starts on the template picked in the /templates gallery (?template=)", async () => {
    searchParams = new URLSearchParams({ template: "album" });
    const user = await open();
    await fillWedding(user);
    await user.click(next());
    expect(screen.getAllByRole("radio")[0]).toBeChecked();
    expect(screen.getAllByRole("radio")[0]).toHaveAccessibleName(getTemplate("album").name);
  });

  it("prefills bride/groom/date from query params", async () => {
    searchParams = new URLSearchParams({ bride: "Ana", groom: "Bruno", date: "2030-06-15" });
    await open();
    expect(screen.getByLabelText("Nome da noiva")).toHaveValue("Ana");
    expect(screen.getByLabelText("Nome do noivo")).toHaveValue("Bruno");
    expect(screen.getByLabelText("Data do casamento")).toHaveValue("2030-06-15");
  });
});
