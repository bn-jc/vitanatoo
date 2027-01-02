import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams(window.location.search) }));

import SignupCard from "@/app/criar-conta/SignupCard";
import LoginPage from "@/app/login/LoginPage";
import UnsavedInvitation from "@/components/dashboard/UnsavedInvitation";
import { InstanceProvider } from "@/lib/InstanceContext";
import { keepReady, readReady, SAVE_READY_PATH } from "@/lib/ready-invitation";
import { saveSignupDraft } from "@/lib/signup-draft";
import ContinueInvitation from "./ContinueInvitation";

const keep = () => keepReady({ from: "", templateId: "lilas-ouro-rosa", details: { type: "birthday", brideName: "", groomName: "", honoreeName: "Kiara", honoreePronoun: "ela", honoreeAge: "4", eventDate: "2030-09-04" } });

/** An invitation made before the account, wherever they turn up next. */
describe("an invitation waiting to be saved", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/"); });

  it("is offered again on the landing page", () => {
    const { unmount } = render(<ContinueInvitation />);
    expect(screen.getByText("Criem o vosso convite antes de pagar. Nem precisam de conta para o ver.")).toBeInTheDocument();
    unmount();
    keep();
    render(<ContinueInvitation />);
    expect(screen.getByRole("link", { name: "Continuar: Aniversário da Kiara" })).toHaveAttribute("href", "/criar-convite?passo=modelo");
  });

  it("is what the account keeps, even opening the sign-up page by itself", () => {
    const { unmount } = render(<SignupCard siteHost="vitana.rsvp" next={null} plan={null} free />);
    expect(screen.getByRole("heading", { name: "Criar conta" })).toBeInTheDocument();
    unmount();
    keep();
    render(<SignupCard siteHost="vitana.rsvp" next={null} plan={null} free />);
    expect(screen.getByText("Passo 3 de 3")).toBeInTheDocument();
    expect(screen.getByText("Aniversário da Kiara")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", `/login?next=${encodeURIComponent(SAVE_READY_PATH)}`);
  });

  it("is shown logging in to save it, with the way back to it", () => {
    keep();
    window.history.replaceState(null, "", `/login?next=${encodeURIComponent(SAVE_READY_PATH)}`);
    render(<InstanceProvider value={{ mode: "platform", sales: { whatsapp: null, email: null }, photoBase: null }}><LoginPage /></InstanceProvider>);
    expect(screen.getByRole("heading", { name: "Entre para guardar o convite" })).toBeInTheDocument();
    expect(screen.getByText("Aniversário da Kiara")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao convite" })).toHaveAttribute("href", "/criar-convite?passo=modelo");
  });

  it("brings the number typed signing up to the login", () => {
    keep();
    saveSignupDraft({ details: { name: "Ana", phone: "841234567", email: "", handle: "" }, handleEdited: false, codeSentAt: null });
    window.history.replaceState(null, "", `/login?next=${encodeURIComponent(SAVE_READY_PATH)}`);
    render(<InstanceProvider value={{ mode: "platform", sales: { whatsapp: null, email: null }, photoBase: null }}><LoginPage /></InstanceProvider>);
    expect(screen.getByLabelText("Telemóvel")).toHaveValue("841234567");
  });

  it("is on the dashboard to save, or to let go", async () => {
    keep();
    render(<UnsavedInvitation />);
    expect(screen.getByRole("link", { name: "Guardar" })).toHaveAttribute("href", SAVE_READY_PATH);
    await userEvent.setup().click(screen.getByRole("button", { name: "Não guardar" }));
    expect(screen.queryByText(/por guardar/)).not.toBeInTheDocument();
    expect(readReady()).toBeNull();
  });
});
