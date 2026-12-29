import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";

const pushMock = vi.fn();
const errorMock = vi.fn();
// Stable across renders, like Next's real router — the page's load effect
// depends on it and would otherwise re-fetch (and reset state) every render.
const router = { push: pushMock };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useParams: () => ({ id: "inv1" }),
}));

vi.mock("@/components/ui/Toast", () => ({
  useToast: () => ({ success: vi.fn(), error: errorMock, info: vi.fn(), toast: vi.fn() }),
}));

vi.mock("@/components/ui/ThemeToggle", () => ({ default: () => null }));

vi.mock("@/lib/users", () => ({ getCurrentUser: vi.fn() }));

vi.mock("@/lib/photo-upload", () => ({ uploadFramedPhoto: vi.fn() }));

vi.mock("@/lib/invitations", () => ({
  getInvitation: vi.fn(),
  saveInvitationResult: vi.fn(),
  getGuests: vi.fn(),
  getMessages: vi.fn(),
  // The retention notice (RetentionNotice): no deletion date, so no notice.
  getRetentionDate: vi.fn(),
}));

import { getCurrentUser } from "@/lib/users";
import { getInvitation, saveInvitationResult, getGuests, getMessages, getRetentionDate } from "@/lib/invitations";
import { uploadFramedPhoto } from "@/lib/photo-upload";
import InvitationDetail from "./page";

const saveInvitationMock = vi.mocked(saveInvitationResult);

const draft = {
  id: "inv1",
  userId: "u1",
  slug: "sabado",
  brideName: "Ana",
  groomName: "João",
  eventDate: "2027-05-01T15:00:00.000Z",
  status: "DRAFT",
  templateId: "onyx",
  showGuestbook: false,
  showCountdown: false,
  showSeating: false,
};

beforeEach(() => {
  pushMock.mockReset();
  errorMock.mockReset();
  window.history.replaceState(null, "", "/dashboard/inv1");
  vi.mocked(getCurrentUser).mockReset().mockResolvedValue({ id: "u1", phone: "841234567", name: "Casal" } as never);
  vi.mocked(getInvitation).mockReset().mockResolvedValue({ ...draft } as never);
  vi.mocked(getGuests).mockReset().mockResolvedValue([]);
  vi.mocked(getMessages).mockReset().mockResolvedValue([]);
  vi.mocked(getRetentionDate).mockReset().mockResolvedValue(null);
  saveInvitationMock.mockReset();
});

async function publish() {
  render(<InvitationDetail />);
  fireEvent.click(await screen.findByRole("button", { name: "Publicar" }));
  const dialog = screen.getByRole("alertdialog", { name: "Publicar o convite?" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Publicar" }));
}

describe("<InvitationDetail /> publish toggle", () => {
  it("shows the invitation as published once the save succeeds", async () => {
    saveInvitationMock.mockResolvedValue({ invitation: { ...draft, status: "PUBLISHED" } } as never);
    await publish();
    await waitFor(() => expect(screen.getByRole("button", { name: "Publicado" })).toBeInTheDocument());
    expect(errorMock).not.toHaveBeenCalled();
  });

  it("keeps it a draft and shows the server's reason when the save fails (e.g. no plan yet)", async () => {
    saveInvitationMock.mockResolvedValue({ error: "Para publicar o convite, precisa de um plano." });
    await publish();
    await waitFor(() => expect(errorMock).toHaveBeenCalledWith("Para publicar o convite, precisa de um plano."));
    expect(screen.getByRole("button", { name: "Publicar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publicado" })).not.toBeInTheDocument();
  });
});

describe("<InvitationDetail /> with no guests yet", () => {
  it("counts nothing, and keeps 'Publicar' quiet until there's a place and a guest", async () => {
    const { unmount } = render(<InvitationDetail />);
    expect(await screen.findByRole("button", { name: "Publicar" })).toHaveClass("btn-ghost");
    expect(screen.queryByText("Estado do Planeamento")).not.toBeInTheDocument();
    expect(screen.queryByText("Atividade Recente")).not.toBeInTheDocument();
    expect(screen.queryByText("Confirmados")).not.toBeInTheDocument();
    unmount();
    vi.mocked(getInvitation).mockResolvedValue({ ...draft, location: "Maputo" } as never);
    vi.mocked(getGuests).mockResolvedValue([{ id: "g1", name: "Ana", count: 1, status: "PENDING" }] as never);
    render(<InvitationDetail />);
    // Then it's the next step's button that stands out: the only filled one.
    const filled = await screen.findByRole("button", { name: /Publicar convite/ });
    expect([...document.querySelectorAll(".btn-primary")]).toEqual([filled]);
    expect(screen.getByText("Estado do Planeamento")).toBeInTheDocument();
  });

  it("publishing says what would still make it theirs, unless they put that aside", async () => {
    vi.mocked(getInvitation).mockResolvedValue({ ...draft, location: "Maputo", eventDate: "2090-05-01T00:00:00.000Z" } as never);
    vi.mocked(getGuests).mockResolvedValue([{ id: "g1", name: "Ana", count: 1, status: "PENDING" }] as never);
    localStorage.clear();
    render(<InvitationDetail />);
    fireEvent.click(await screen.findByRole("button", { name: "Publicar" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/Ainda pode juntar: .*nomes dos pais.* Agora ou depois de publicar\./);
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Não sugerir isto" }));
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(screen.getByRole("alertdialog")).not.toHaveTextContent("Ainda pode juntar");
  });

  it("the essentials come right after the next step, and offer the cover photo only once", async () => {
    vi.mocked(getInvitation).mockResolvedValue({ ...draft, splashImage: "", location: "Maputo", eventDate: "2090-05-01T00:00:00.000Z" } as never);
    vi.mocked(getGuests).mockResolvedValue([{ id: "g1", name: "Ana", count: 1, status: "PENDING" }] as never);
    localStorage.clear();
    render(<InvitationDetail />);
    const essentials = await screen.findByRole("region", { name: "Para o convite ficar ainda mais bonito" });
    expect(screen.getByRole("region", { name: "Próximo passo" }).nextElementSibling).toBe(essentials);
    expect(screen.queryByText("Adicionar foto de capa")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Não sugerir isto" }));
    expect(essentials).not.toBeInTheDocument();
    expect(screen.getByText("Adicionar foto de capa")).toBeInTheDocument();
  });
});

describe("<InvitationDetail /> just created", () => {
  const created = async () => {
    window.history.replaceState(null, "", "/dashboard/inv1?created=true");
    render(<InvitationDetail />);
    await screen.findByRole("heading", { name: "O seu convite está criado" });
  };
  const addPhoto = () => fireEvent.change(screen.getByLabelText("Foto de capa"), { target: { files: [new File(["x"], "foto.jpg", { type: "image/jpeg" })] } });

  it("shows the real invitation, and 'Agora não' leaves for good", async () => {
    await created();
    expect(screen.getByTitle("O convite, como os convidados o veem")).toHaveAttribute("src", expect.stringContaining("/sabado/preview"));
    fireEvent.click(screen.getByRole("button", { name: "Agora não" }));
    expect(screen.queryByText("O seu convite está criado")).not.toBeInTheDocument();
    expect(window.location.search).toBe("");
  });

  it("saves the cover photo framed on its faces", async () => {
    vi.mocked(uploadFramedPhoto).mockResolvedValue({ url: "capa.jpg", focus: "40% 10%" });
    saveInvitationMock.mockResolvedValue({ invitation: { ...draft, splashImage: "capa.jpg", splashFocus: "40% 10%" } } as never);
    await created();
    addPhoto();
    expect(await screen.findByRole("button", { name: "Seguinte: local e horas" })).toBeInTheDocument();
    expect(saveInvitationMock).toHaveBeenCalledWith(expect.objectContaining({ splashImage: "capa.jpg", splashFocus: "40% 10%", splashReveal: true }));
  });

  it("says why a photo failed, and can take another", async () => {
    vi.mocked(uploadFramedPhoto).mockRejectedValue(new Error("Não conseguimos abrir esta foto."));
    await created();
    addPhoto();
    expect(await screen.findByRole("alert")).toHaveTextContent("A foto não foi adicionada. Não conseguimos abrir esta foto.");
    expect(screen.getByRole("button", { name: /Tentar de novo/ })).toBeEnabled();
  });

  it("isn't there otherwise", async () => {
    render(<InvitationDetail />);
    await screen.findByRole("button", { name: "Publicar" });
    expect(screen.queryByText("O seu convite está criado")).not.toBeInTheDocument();
  });
});
