import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";

const address = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }), useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(address.query) }));

vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));

import EssentialsNext from "./EssentialsNext";

const updateInv = vi.fn();
const handleFileSelect = vi.fn();
const show = (extra: Partial<Invitation>) => {
  const inv = { id: "inv1", type: "wedding", eventDate: "2090-01-01", splashImage: "https://x/a.jpg", ...extra } as Invitation;
  return render(<SettingsContext.Provider value={{ inv, isDirty: false, saveProblems: [], updateInv, handleFileSelect } as unknown as React.ContextType<typeof SettingsContext>}><EssentialsNext /></SettingsContext.Provider>);
};
beforeEach(() => { address.query = "ideia=parents"; });

it("leads to the next one missing, and round to one skipped before", () => {
  const { unmount } = show({});
  expect(screen.getByRole("link", { name: /Seguinte: Fotos dos noivos/ })).toHaveAttribute("href", "/dashboard/inv1/settings/sections?ideia=couple-photos#couple");
  unmount();
  address.query = "ideia=story";
  show({ brideImage: "https://x/b.jpg", groomImage: "https://x/c.jpg" });
  expect(screen.getByRole("link", { name: /Seguinte: Nomes dos pais/ })).toBeInTheDocument();
});

it("says when it's all there", () => {
  show({ brideMother: "Luísa", brideImage: "https://x/b.jpg", groomImage: "https://x/c.jpg", showStory: true, storyContent: "Foi na escola." });
  expect(screen.getByText("Está tudo!")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Voltar ao Início" })).toHaveAttribute("href", "/dashboard/inv1");
});

it("isn't there for someone who came to the settings on their own", () => {
  address.query = "";
  const { container } = show({});
  expect(container).toBeEmptyDOMElement();
});

it("turns the balloons on, and takes the cover photo, without going anywhere", () => {
  address.query = "ideia=gallery";
  const party = { type: "birthday", honoreeName: "Ayla", hostsLine: "Luísa", galleryImages: [], brideImage: "", groomImage: "" } as Partial<Invitation>;
  const { unmount } = show(party);
  fireEvent.click(screen.getByRole("button", { name: "Ligar: Balões a voar" }));
  expect(updateInv).toHaveBeenCalledWith({ specialEffect: "balloons" });
  unmount();
  show({ ...party, specialEffect: "balloons", splashImage: "" });
  expect(screen.getByRole("button", { name: /Seguinte: Foto de capa/ })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Foto de capa"), { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
  expect(handleFileSelect).toHaveBeenCalledWith(expect.anything(), "splashImage");
  // Still missing with nothing uploading: it failed.
  expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
});
