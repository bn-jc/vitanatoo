import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Guest, Invitation } from "@/lib/invitations";

vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/lib/invitations", () => ({ saveInvitationResult: vi.fn(async (invitation: unknown) => ({ invitation })) }));

import { saveInvitationResult } from "@/lib/invitations";
import IdeasCard from "./IdeasCard";

const inv = { id: "inv1", templateId: "onyx", splashImage: "https://x/a.jpg", galleryImages: [], eventDate: "2090-01-01" } as unknown as Invitation;
const guests = [{ id: "g1", name: "Ana", count: 2, status: "PENDING" }] as Guest[];

beforeEach(() => localStorage.clear());

it("turns a suggestion on there and then", async () => {
  const onSaved = vi.fn();
  render(<IdeasCard inv={inv} guests={guests} onSaved={onSaved} />);
  fireEvent.click(screen.getByRole("button", { name: "Ligar: Nomes dos acompanhantes" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(saveInvitationResult).toHaveBeenCalledWith(expect.objectContaining({ id: "inv1", askCompanionNames: true }));
});

it("remembers what was put aside, and still lists it with everything else", () => {
  const { unmount } = render(<IdeasCard inv={inv} guests={guests} onSaved={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Não sugerir: Nomes dos acompanhantes" }));
  unmount();
  render(<IdeasCard inv={inv} guests={guests} onSaved={vi.fn()} />);
  expect(screen.queryByText("Nomes dos acompanhantes")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Ver tudo/ }));
  expect(screen.getByRole("link", { name: "Nomes dos acompanhantes", hidden: true })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Já tem: Confirmação no convite/, hidden: true })).toHaveAttribute("href", "/dashboard/inv1/settings/sections#rsvp");
});
