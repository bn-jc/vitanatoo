import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SignupForm from "./SignupForm";

const fetchMock = vi.fn();
const reply = (ok: boolean, data: unknown = {}) => ({ ok, status: ok ? 200 : 400, json: async () => data });
const started = () => fetchMock.mock.calls.filter(([url]) => url === "/api/auth/signup/start");

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset().mockImplementation(async (url: string, init: { body: string }) => {
    if (url !== "/api/auth/signup/check") return reply(true);
    const { name, handle } = JSON.parse(init.body);
    return reply(true, { handle: null, phone: null, suggestions: name && !handle ? ["ana-machava"] : [] });
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const open = () => render(<SignupForm siteHost="vitana.rsvp" onSignedUp={vi.fn()} />);
const submit = () => screen.getByRole("button", { name: "Receber código" });

describe("<SignupForm />", () => {
  it("says what's missing when tapped too early, and goes to the first of them", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Nome"), "Ana Machava");
    await user.click(submit());
    expect(screen.getByText("Escreva o seu número de telemóvel.")).toBeInTheDocument();
    expect(screen.getByText("Escreva o seu e-mail.")).toBeInTheDocument();
    expect(screen.getByLabelText("Telemóvel")).toHaveFocus();
    expect(screen.getByLabelText("Telemóvel")).toHaveAccessibleDescription("Escreva o seu número de telemóvel.");
    expect(started()).toHaveLength(0);
  });

  it("fills the link name in by itself, as a line and not a field, and sends it", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Nome"), "Ana Machava");
    await user.type(screen.getByLabelText("Telemóvel"), "841234567");
    await user.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");
    // Straight away, before the live check has answered.
    await user.click(submit());
    await waitFor(() => expect(started()).toHaveLength(1));
    expect(JSON.parse(started()[0][1].body)).toMatchObject({ handle: "ana-machava" });
    expect(await screen.findByText("Confirme o número")).toBeInTheDocument();
  });

  it("opens the link name to change it", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Nome"), "Ana Machava");
    expect(await screen.findByText("vitana.rsvp/ana-machava/…")).toBeInTheDocument();
    expect(screen.queryByLabelText("Nome no link dos convites")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mudar o nome no link" }));
    expect(screen.getByLabelText("Nome no link dos convites")).toHaveFocus();
  });

  it("shows the field when the server refuses the link name", async () => {
    const user = userEvent.setup();
    open();
    await user.type(screen.getByLabelText("Nome"), "Ana Machava");
    await user.type(screen.getByLabelText("Telemóvel"), "841234567");
    await user.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");
    await screen.findByText("vitana.rsvp/ana-machava/…");
    fetchMock.mockResolvedValue(reply(false, { error: "Verifique os dados.", problems: { handle: "Este nome já está em uso." } }));
    await user.click(submit());
    expect(await screen.findByText("Este nome já está em uso.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome no link dos convites")).toHaveFocus();
  });
});
