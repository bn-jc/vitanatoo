import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import PlanOfferCard from "./PlanOfferCard";
import { EVENT_PLANS, toPlanInfo } from "@/lib/plans";
import type { PlanOffer } from "@/lib/plan-offer";

const plans = EVENT_PLANS.map((p) => ({ ...toPlanInfo({ id: p.name, ...p }), customers: 0, invitations: 0 }));
const offer: PlanOffer = { name: "Namorados", from: "2027-02-10", until: "2027-02-14", prices: { Essencial: 750 } };
const onSave = vi.fn(async () => null as string | null);
const onRemove = vi.fn(async () => null as string | null);
const show = (current: PlanOffer | null) => render(<PlanOfferCard plans={plans} offer={current} disabled={false} onSave={onSave} onRemove={onRemove} />);
const press = (name: string) => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => { vi.clearAllMocks(); vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-02-12T10:00:00Z") }); });
afterEach(() => vi.useRealTimers());

describe("<PlanOfferCard />", () => {
  it("says what's wrong, confirms each price against the normal one, then saves", async () => {
    show(null);
    await press("Nova oferta");
    type("Nome da oferta", "Namorados");
    type("Primeiro dia", "2027-02-13");
    type("Último dia", "2027-02-14");
    type("Essencial (MZN)", "1000");
    await press("Guardar oferta");
    expect(screen.getByText(/Essencial tem de ser menor/)).toBeInTheDocument();
    type("Essencial (MZN)", "750");
    await press("Guardar oferta");
    const dialog = screen.getByRole("alertdialog");
    expect(dialog).toHaveTextContent(/De 13 de fevereiro a 14 de fevereiro.*primeiro dia/);
    expect(dialog).toHaveTextContent(/Essencial1.000 MZN.*750 MZN/);
    expect(dialog).not.toHaveTextContent("Completo");
    expect(onSave).not.toHaveBeenCalled();
    await press("Marcar oferta");
    expect(onSave).toHaveBeenCalledWith({ name: "Namorados", from: "2027-02-13", until: "2027-02-14", prices: { Essencial: 750 } });
    expect(screen.getByRole("status")).toHaveTextContent("Guardada.");
  });

  it("shows a running one, ends it only once confirmed, and keeps the form when a save fails", async () => {
    show(offer);
    expect(screen.getByText(/A decorrer/)).toBeInTheDocument();
    await press("Terminar já");
    expect(onRemove).not.toHaveBeenCalled();
    await act(async () => { fireEvent.click(screen.getAllByRole("button", { name: "Terminar já" }).at(-1)!); });
    expect(onRemove).toHaveBeenCalledOnce();
    onSave.mockResolvedValueOnce("Não deu.");
    await press("Mudar oferta");
    type("Essencial (MZN)", "800");
    await press("Guardar oferta");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Mudar oferta" })); });
    expect(screen.getByText("Não deu.")).toBeInTheDocument();
    expect(screen.getByLabelText("Essencial (MZN)")).toHaveValue("800");
  });

  it("starts afresh once one is over", async () => {
    vi.setSystemTime(new Date("2027-02-20T10:00:00Z"));
    show(offer);
    expect(screen.getByText(/Terminou/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Terminar já" })).toBeNull();
    await press("Nova oferta");
    expect(screen.getByLabelText("Nome da oferta")).toHaveValue("");
  });
});
