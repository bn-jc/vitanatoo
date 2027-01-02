import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const push = vi.fn();
const replace = vi.fn();
const router = { push, replace };
const error = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams(window.location.search) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ error, success: vi.fn(), info: vi.fn(), toast: vi.fn() }) }));
vi.mock("@/lib/invitations", async (original) => ({ ...(await original<typeof import("@/lib/invitations")>()), createInvitation: vi.fn() }));

import { createInvitation } from "@/lib/invitations";
import { keepReady, readReady, type ReadyInvitation } from "@/lib/ready-invitation";
import InvitationWizard from "./InvitationWizard";

const createMock = vi.mocked(createInvitation);
const at = (path: string) => window.history.replaceState(null, "", path);
const READY: ReadyInvitation = {
  from: "",
  templateId: "onyx",
  details: { type: "wedding", brideName: "Sofia", groomName: "Marco", honoreeName: "", honoreePronoun: null, honoreeAge: "", eventDate: "2030-12-31" },
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.scrollTo = vi.fn() as never;
  [push, replace, error, createMock].forEach((m) => m.mockReset());
});

async function makeOne(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nome da noiva"), "Sofia");
  await user.type(screen.getByLabelText("Nome do noivo"), "Marco");
  fireEvent.change(screen.getByLabelText("Data do casamento"), { target: { value: "2030-12-31" } });
  await user.click(screen.getByRole("button", { name: /Escolher o modelo/ }));
}

describe("before having an account (/criar-convite)", () => {
  it("keeps the invitation in the browser and goes on to the account, creating nothing yet", async () => {
    at("/criar-convite?plano=Essencial");
    const user = userEvent.setup();
    render(<InvitationWizard visitor plan="Essencial" />);
    expect(screen.getByText("Passo 1 de 3")).toBeInTheDocument();
    expect(screen.getByText("Essencial").parentElement).toHaveTextContent("Plano Essencial. Crie primeiro o convite, sem pagar nada.");
    await makeOne(user);
    // Said beside the button, which is always on the screen.
    expect(screen.getByRole("button", { name: "Guardar o convite" }).parentElement).toHaveTextContent("A seguir: a conta, grátis.");
    await user.click(screen.getByRole("button", { name: "Guardar o convite" }));
    expect(push).toHaveBeenCalledWith(`/criar-conta?next=${encodeURIComponent("/dashboard/new?guardar=1")}&plano=Essencial`);
    expect(readReady()).toMatchObject({ templateId: "marfim", details: { brideName: "Sofia", groomName: "Marco", eventDate: "2030-12-31" } });
    expect(createMock).not.toHaveBeenCalled();
  });

  it("is still there coming back from the sign-up page, on the chosen template", async () => {
    keepReady(READY);
    at("/criar-convite?passo=modelo");
    render(<InvitationWizard visitor />);
    expect(await screen.findByRole("heading", { name: "Escolha o modelo" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Mpingo Real" })).toBeChecked();
  });

  it("goes back to the details from there, not to the sign-up page", async () => {
    keepReady(READY);
    at("/criar-convite?plano=Essencial&passo=modelo");
    const back = vi.spyOn(window.history, "back");
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await user.click(await screen.findByRole("button", { name: "Voltar" }));
    expect(screen.getByLabelText("Nome da noiva")).toHaveValue("Sofia");
    expect(window.location.pathname + window.location.search).toBe("/criar-convite?plano=Essencial");
    expect(back).not.toHaveBeenCalled();
    // Having come from the details step, it undoes that step in the browser's history.
    await user.click(screen.getByRole("button", { name: /Escolher o modelo/ }));
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(back).toHaveBeenCalledTimes(1);
    back.mockRestore();
  });

  it("says on the first step that it's free and the account comes last, but not to who has one", () => {
    at("/criar-convite");
    const { unmount } = render(<InvitationWizard visitor />);
    expect(screen.getByText("Grátis até 100 pessoas. A conta só no fim.")).toBeInTheDocument();
    unmount();
    render(<InvitationWizard />);
    expect(screen.queryByText(/A conta só no fim/)).not.toBeInTheDocument();
  });

  it("another template asked for since wins, with the names kept", async () => {
    keepReady(READY);
    at("/criar-convite?template=album");
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await waitFor(() => expect(screen.getByLabelText("Nome da noiva")).toHaveValue("Sofia"));
    await user.click(screen.getByRole("button", { name: /Escolher o modelo/ }));
    expect(screen.getByRole("radio", { name: "Álbum" })).toBeChecked();
    expect(screen.getAllByRole("radio", { checked: true })).toHaveLength(1);
  });

  it("opens the invitation whole, and closes it", async () => {
    keepReady(READY);
    at("/criar-convite?passo=modelo");
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await user.click(await screen.findByRole("button", { name: "Abrir o convite" }));
    expect(screen.getByRole("dialog", { name: "O seu convite" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("goes on from the invitation seen whole", async () => {
    keepReady(READY);
    at("/criar-convite?passo=modelo");
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await user.click(await screen.findByRole("button", { name: "Abrir o convite" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar o convite" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(`/criar-conta?next=${encodeURIComponent("/dashboard/new?guardar=1")}`));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("stops a date already gone, a wrong year most likely", async () => {
    at("/criar-convite");
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await user.type(screen.getByLabelText("Nome da noiva"), "Sofia");
    await user.type(screen.getByLabelText("Nome do noivo"), "Marco");
    const date = screen.getByLabelText("Data do casamento");
    fireEvent.change(date, { target: { value: "2020-12-31" } });
    await user.click(screen.getByRole("button", { name: /Escolher o modelo/ }));
    expect(date).toHaveFocus();
    expect(date).toHaveAccessibleDescription("Esta data já passou. Confirme o ano.");
  });

  it("chooses with the arrow keys, one Tab stop per group", async () => {
    at("/criar-convite");
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await user.click(screen.getByRole("radio", { name: "Casamento" }));
    await user.keyboard("{ArrowRight}");
    const birthday = screen.getByRole("radio", { name: "Aniversário" });
    expect(birthday).toBeChecked();
    expect(birthday).toHaveFocus();
    expect(screen.getByRole("radio", { name: "Casamento" })).toHaveAttribute("tabindex", "-1");
    // None chosen yet: the first is where Tab lands, and what's wrong is said on the group.
    expect(screen.getByRole("radio", { name: "Ela" })).toHaveAttribute("tabindex", "0");
    await user.type(screen.getByLabelText("Quem faz anos?"), "Ayla");
    await user.click(screen.getByRole("button", { name: /Escolher o modelo/ }));
    expect(screen.getByRole("radiogroup", { name: "Ela ou ele?" })).toHaveAccessibleDescription("Escolha uma das duas.");
  });

  it("goes to the other templates when asked for all", async () => {
    keepReady({ ...READY, templateId: "marfim" });
    at("/criar-convite?passo=modelo");
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = scrolled;
    const user = userEvent.setup();
    render(<InvitationWizard visitor />);
    await user.click(await screen.findByRole("button", { name: /Ver todos/ }));
    expect(screen.getAllByRole("radio")[3]).toHaveFocus();
    expect(scrolled).toHaveBeenCalled();
  });
});

describe("with the account just created (/dashboard/new?guardar=1)", () => {
  beforeEach(() => at("/dashboard/new?guardar=1"));

  it("saves it by itself, once, and opens its dashboard", async () => {
    keepReady(READY);
    createMock.mockResolvedValue({ id: "inv1" } as never);
    render(<InvitationWizard />);
    expect(screen.getByRole("status")).toHaveTextContent("A guardar o seu convite…");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard/inv1?created=true"));
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock.mock.calls[0][0]).toMatchObject({ title: "Marco & Sofia", templateId: "onyx" });
    expect(readReady()).toBeNull();
    // Opening the address again finds nothing to save.
    cleanup();
    render(<InvitationWizard />);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "O que vai celebrar?" })).toBeInTheDocument();
  });

  it("one whose date has passed since is there to correct, not lost", async () => {
    keepReady({ ...READY, details: { ...READY.details, eventDate: "2020-12-31" } });
    render(<InvitationWizard />);
    await waitFor(() => expect(screen.getByLabelText("Nome da noiva")).toHaveValue("Sofia"));
    expect(createMock).not.toHaveBeenCalled();
  });

  it("loses nothing when saving fails: it's on the page, to try again", async () => {
    keepReady(READY);
    createMock.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "inv1" } as never);
    const user = userEvent.setup();
    render(<InvitationWizard />);
    const again = await screen.findByRole("button", { name: "Criar convite" });
    expect(error).toHaveBeenCalled();
    expect(readReady()).toMatchObject(READY);
    await user.click(again);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/inv1?created=true"));
    expect(createMock.mock.calls[1][0]).toMatchObject({ brideName: "Sofia", templateId: "onyx" });
    expect(readReady()).toBeNull();
  });
});

it("with an account and no invitations, one kept in the browser is there to create", async () => {
  keepReady(READY);
  at("/onboarding");
  render(<InvitationWizard resume />);
  expect(await screen.findByRole("button", { name: "Criar convite" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Mpingo Real" })).toBeChecked();
});

it("making another invitation leaves the kept one alone", async () => {
  keepReady(READY);
  at("/dashboard/new");
  createMock.mockResolvedValue({ id: "inv2" } as never);
  const user = userEvent.setup();
  render(<InvitationWizard />);
  expect(screen.getByLabelText("Nome da noiva")).toHaveValue("");
  await makeOne(user);
  await user.click(screen.getByRole("button", { name: "Criar convite" }));
  await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/inv2?created=true"));
  expect(readReady()).toMatchObject(READY);
});

it("forgets a kept invitation after a week, and ignores anything else found there", () => {
  vi.useFakeTimers();
  keepReady(READY);
  vi.advanceTimersByTime(8 * 24 * 60 * 60 * 1000);
  expect(readReady()).toBeNull();
  vi.useRealTimers();
  localStorage.setItem("vitana.readyInvitation", JSON.stringify({ savedAt: Date.now(), details: {} }));
  expect(readReady()).toBeNull();
});
