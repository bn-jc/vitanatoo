import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import PaymentAccountsCard from "./PaymentAccountsCard";

const stored = { mpesa: { number: "840000000", name: "Ana Silva" }, emola: null };
const answer = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
afterEach(() => vi.unstubAllGlobals());

describe("<PaymentAccountsCard />", () => {
  it("shows what's saved, says why a change is refused, then saves it", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(answer({ accounts: stored }))
      .mockResolvedValueOnce(answer({ error: "Não deu." }, 500))
      .mockResolvedValueOnce(answer({ accounts: { ...stored, emola: { number: "860000000", name: "Rui" } } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<PaymentAccountsCard />);
    expect(await screen.findByText("84 000 0000, em nome de Ana Silva")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    press("Alterar dados");
    expect(screen.getByLabelText("Número M-Pesa")).toHaveValue("84 000 0000");
    fireEvent.change(screen.getByLabelText("Número e-Mola"), { target: { value: "860000000" } });
    press("Guardar dados");
    expect(screen.getByText(/Falta o nome da conta e-Mola/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nome da conta e-Mola"), { target: { value: "Rui" } });
    press("Guardar dados");
    expect(screen.getByRole("alertdialog")).toHaveTextContent(/e-MolaNão aceitamos.*86 000 0000, em nome de Rui/);
    expect(screen.getByRole("alertdialog")).not.toHaveTextContent("M-Pesa");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    press("Mudar dados");
    expect(await screen.findByText("Não deu.")).toBeInTheDocument();
    expect(screen.getByLabelText("Número e-Mola")).toHaveValue("860000000");
    press("Guardar dados");
    press("Mudar dados");
    expect(await screen.findByText("Guardado.")).toBeInTheDocument();
    expect(screen.getByText("86 000 0000, em nome de Rui")).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[2][1].body).emola).toEqual({ number: "860000000", name: "Rui" });
  });

  it("offers no form to save over what couldn't be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer({ error: "Erro ao carregar" }, 500)));
    render(<PaymentAccountsCard />);
    expect(await screen.findByText("Erro ao carregar")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
