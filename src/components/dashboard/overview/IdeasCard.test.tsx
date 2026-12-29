import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Guest, Invitation } from "@/lib/invitations";

vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/lib/invitations", () => ({ saveInvitationResult: vi.fn(async (invitation: unknown) => ({ invitation })) }));

import { saveInvitationResult } from "@/lib/invitations";
import IdeasCard from "./IdeasCard";

// A wedding with everything that's recommended first, so the single suggestions show.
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

it("recommends what a wedding still lacks first, until it's put aside", () => {
  const { unmount } = render(<IdeasCard inv={{ ...inv, brideMother: "", groomImage: "" }} guests={guests} onSaved={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "Para o convite ficar ainda mais bonito" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Nomes dos pais" })).toHaveAttribute("href", "/dashboard/inv1/settings/sections?ideia=parents#parents");
  expect(screen.getByText("Os nomes dos pais ficam logo no início, com a bênção deles.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Fotos dos noivos" })).toHaveAttribute("href", "/dashboard/inv1/settings/sections?ideia=couple-photos#couple");
  expect(screen.getByRole("link", { name: "Já tem: Foto de capa" })).toBeInTheDocument();
  // Nothing else beside it.
  expect(screen.queryByText("Nomes dos acompanhantes")).toBeNull();
  fireEvent.click(dismissButtons()[0]);
  expect(screen.queryByRole("heading", { name: "Para o convite ficar ainda mais bonito" })).toBeNull();
  unmount();
  render(<IdeasCard inv={{ ...inv, brideMother: "" }} guests={guests} onSaved={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "Nomes dos acompanhantes" })).toBeInTheDocument();
});

it("recommends a birthday its own things, never a wedding's", async () => {
  render(<IdeasCard inv={{ ...inv, type: "birthday", honoreeName: "Ayla" } as Invitation} guests={guests} onSaved={vi.fn()} />);
  expect(screen.getByRole("link", { name: "Quem convida" })).toHaveAttribute("href", "/dashboard/inv1/settings?ideia=hosts#settings-hosts-line");
  expect(document.querySelector(".ideas")!.textContent).not.toMatch(/noiv|pais|vossa/i);
  // One tap: nothing to look for.
  fireEvent.click(screen.getByRole("button", { name: "Balões a voar" }));
  await waitFor(() => expect(saveInvitationResult).toHaveBeenCalledWith(expect.objectContaining({ specialEffect: "balloons" })));
});
