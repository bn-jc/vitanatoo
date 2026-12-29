import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Guest, Invitation } from "@/lib/invitations";

vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/lib/invitations", () => ({ saveInvitationResult: vi.fn(async (invitation: unknown) => ({ invitation })) }));

import { saveInvitationResult } from "@/lib/invitations";
import IdeasCard from "./IdeasCard";

const inv = { id: "inv1", templateId: "onyx", splashImage: "https://x/a.jpg", galleryImages: [], eventDate: "2090-01-01", location: "Maputo", brideImage: "https://x/b.jpg", groomImage: "https://x/c.jpg", brideMother: "Luísa", showStory: true, storyContent: "Foi na escola." } as unknown as Invitation;
const guests = [{ id: "g1", name: "Ana", count: 2, status: "PENDING" }] as Guest[];
const dismissButtons = () => screen.queryAllByRole("button", { name: /^Não sugerir/ });

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(Math, "random").mockReturnValue(0);
});

it("turns its one suggestion on there and then", async () => {
  const onSaved = vi.fn();
  render(<IdeasCard inv={inv} guests={guests} onSaved={onSaved} />);
  expect(dismissButtons()).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Ligar: Nomes dos acompanhantes" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(saveInvitationResult).toHaveBeenCalledWith(expect.objectContaining({ id: "inv1", askCompanionNames: true }));
});

it("rests once put aside, and still lists everything on request", () => {
  const { unmount } = render(<IdeasCard inv={inv} guests={guests} onSaved={vi.fn()} />);
  fireEvent.click(dismissButtons()[0]);
  expect(dismissButtons()).toHaveLength(0);
  unmount();
  render(<IdeasCard inv={inv} guests={guests} onSaved={vi.fn()} />);
  expect(dismissButtons()).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /Ver tudo/ }));
  expect(screen.getByRole("link", { name: "Nomes dos acompanhantes", hidden: true })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Já tem: Confirmação no convite/, hidden: true })).toHaveAttribute("href", "/dashboard/inv1/settings/sections#rsvp");
});

it("suggests nothing while the place is still being asked", () => {
  render(<IdeasCard inv={{ ...inv, location: "" }} guests={[]} onSaved={vi.fn()} />);
  expect(dismissButtons()).toHaveLength(0);
});

it("waits while the essentials come first, with everything still listed on request", () => {
  render(<IdeasCard inv={inv} guests={guests} waiting onSaved={vi.fn()} />);
  expect(dismissButtons()).toHaveLength(0);
  expect(screen.getByRole("button", { name: /Ver tudo/ })).toBeInTheDocument();
});
