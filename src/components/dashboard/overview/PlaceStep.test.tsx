import { expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Invitation } from "@/lib/invitations";

vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/lib/invitations", () => ({ saveInvitationResult: vi.fn(async (invitation: unknown) => ({ invitation })) }));

import { saveInvitationResult } from "@/lib/invitations";
import PlaceStep from "./PlaceStep";

const inv = { id: "inv1", programItems: [{ id: "3", time: "16:00", title: "Fotos", location: "" }, { id: "1", time: "15:00", title: "Cerimónia", location: "" }, { id: "2", time: "17:00", title: "Jantar", location: "Casa" }] } as Invitation;

it("saves the place, on the moments without one too, in the order of the corrected hours", async () => {
  const onSaved = vi.fn();
  render(<PlaceStep inv={inv} onSaved={onSaved} onLater={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Guardar/ }));
  expect(screen.getByText("Escreva o local.")).toBeInTheDocument();
  expect(saveInvitationResult).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Local do casamento"), { target: { value: " Salão Nobre " } });
  fireEvent.change(screen.getByLabelText("Hora: Cerimónia"), { target: { value: "18:30" } });
  fireEvent.click(screen.getByRole("button", { name: "Tirar Fotos" }));
  fireEvent.click(screen.getByRole("button", { name: /Guardar/ }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(onSaved.mock.calls[0][0]).toMatchObject({
    location: "Salão Nobre",
    programItems: [{ time: "17:00", location: "Casa" }, { time: "18:30", location: "Salão Nobre" }],
  });
  expect(onSaved.mock.calls[0][0].programItems).toHaveLength(2);
});

it("asks a moment's own place only when it's elsewhere", async () => {
  const onSaved = vi.fn();
  const items = [{ id: "1", time: "10:00", title: "Capítulo 1: Igreja", location: "" }, { id: "2", time: "12:00", title: "Festa", location: "" }];
  render(<PlaceStep inv={{ ...inv, programItems: items } as Invitation} onSaved={onSaved} onLater={vi.fn()} />);
  expect(screen.queryByLabelText("Local: Igreja")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Local do casamento"), { target: { value: "Salão" } });
  // Each moment says where it will be, as the place is typed.
  expect(screen.getAllByText("Salão")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "Mudar o local: Igreja" }));
  fireEvent.change(screen.getByLabelText("Local: Igreja"), { target: { value: "Sé" } });
  expect(screen.getAllByText("Salão")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(onSaved.mock.calls[0][0].programItems).toMatchObject([{ location: "Sé" }, { location: "Salão" }]);
});
