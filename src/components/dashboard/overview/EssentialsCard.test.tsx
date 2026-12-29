import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import type { Invitation } from "@/lib/invitations";

vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/lib/invitations", () => ({ saveInvitationResult: vi.fn(async (invitation: unknown) => ({ invitation })) }));
vi.mock("@/lib/photo-upload", () => ({ uploadFramedPhoto: vi.fn(async () => ({ url: "https://x/capa.jpg", focus: "40% 10%" })) }));

import { useEssentials } from "@/hooks/useEssentials";
import { uploadFramedPhoto } from "@/lib/photo-upload";
import { UPLOAD_FAILED } from "@/lib/upload";
import { saveInvitationResult } from "@/lib/invitations";
import EssentialsCard from "./EssentialsCard";

const wedding = { id: "inv1", templateId: "onyx", splashImage: "https://x/a.jpg", galleryImages: [], eventDate: "2090-01-01", location: "Maputo", brideImage: "https://x/b.jpg", groomImage: "https://x/c.jpg", brideMother: "Luísa", showStory: true, storyContent: "Foi na escola." } as unknown as Invitation;
const birthday = { ...wedding, type: "birthday", honoreeName: "Ayla", splashStyle: "envelope" } as Invitation;

function Card({ start }: { start: Invitation }) {
  const [inv, setInv] = useState(start);
  const { essentials, dismiss } = useEssentials(inv, true, "platform");
  return <EssentialsCard inv={inv} essentials={essentials} onSaved={setInv} onDismiss={dismiss} />;
}
const title = "Para o convite ficar ainda mais bonito";

beforeEach(() => { localStorage.clear(); vi.mocked(saveInvitationResult).mockClear(); });

it("recommends what a wedding still lacks, until it's put aside", () => {
  const lacking = { ...wedding, brideMother: "", groomImage: "" };
  const { unmount } = render(<Card start={lacking} />);
  expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Nomes dos pais" })).toHaveAttribute("href", "/dashboard/inv1/settings/sections?ideia=parents#parents");
  expect(screen.getByText("Os nomes dos pais ficam logo no início, com a bênção deles.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Fotos dos noivos" })).toHaveAttribute("href", "/dashboard/inv1/settings/sections?ideia=couple-photos#couple");
  expect(screen.getByRole("link", { name: "Já tem: Foto de capa" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Não sugerir isto" }));
  expect(screen.queryByRole("region")).toBeNull();
  unmount();
  render(<Card start={lacking} />);
  expect(screen.queryByRole("region")).toBeNull();
});

it("a birthday's own things, never a wedding's, with the balloons one tap away", async () => {
  render(<Card start={birthday} />);
  expect(screen.getByRole("link", { name: "Quem convida" })).toHaveAttribute("href", "/dashboard/inv1/settings?ideia=hosts#settings-hosts-line");
  expect(document.querySelector(".ideas")!.textContent).not.toMatch(/noiv|pais|vossa/i);
  fireEvent.click(screen.getByRole("button", { name: "Balões a voar" }));
  expect(await screen.findByRole("link", { name: "Já tem: Balões a voar" })).toBeInTheDocument();
  // Only what changed: nothing saved elsewhere meanwhile is undone.
  expect(saveInvitationResult).toHaveBeenCalledWith({ id: "inv1", specialEffect: "balloons" });
});

it("takes the cover photo right there, and says so once everything is there", async () => {
  render(<Card start={{ ...wedding, splashImage: "" }} />);
  expect(screen.getByRole("button", { name: "Foto de capa" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Foto de capa", { selector: "input" }), { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
  expect(await screen.findByRole("heading", { name: "Que bonito que ficou!" })).toBeInTheDocument();
  expect(saveInvitationResult).toHaveBeenCalledWith({ id: "inv1", splashImage: "https://x/capa.jpg", splashFocus: "40% 10%", splashReveal: true });
  fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
  await waitFor(() => expect(screen.queryByRole("region")).toBeNull());
});

it("isn't there for an invitation that already has it all", () => {
  render(<Card start={wedding} />);
  expect(screen.queryByRole("region")).toBeNull();
});

it("a photo that fails says why, and stays until they try again", async () => {
  vi.mocked(uploadFramedPhoto).mockRejectedValueOnce(new Error(UPLOAD_FAILED));
  render(<Card start={{ ...wedding, splashImage: "", brideMother: "" }} />);
  const choose = () => fireEvent.change(screen.getByLabelText("Foto de capa", { selector: "input" }), { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
  choose();
  expect(await screen.findByRole("alert")).toHaveTextContent(`A foto não foi adicionada. ${UPLOAD_FAILED}`);
  expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeEnabled();
  expect(saveInvitationResult).not.toHaveBeenCalled();
  choose();
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  // Then it's their photo they see there.
  expect((await screen.findByRole("link", { name: "Já tem: Foto de capa" })).querySelector("img")).toHaveAttribute("src", "https://x/capa.jpg");
});
