import { beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";

const address = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }), useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(address.query) }));

import EssentialsNext from "./EssentialsNext";

const show = (extra: Partial<Invitation>) => {
  const inv = { id: "inv1", type: "wedding", eventDate: "2090-01-01", splashImage: "https://x/a.jpg", ...extra } as Invitation;
  return render(<SettingsContext.Provider value={{ inv, isDirty: false, saveProblems: [] } as unknown as React.ContextType<typeof SettingsContext>}><EssentialsNext /></SettingsContext.Provider>);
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
  expect(screen.getByText("Está tudo")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Voltar ao Início" })).toHaveAttribute("href", "/dashboard/inv1");
});

it("isn't there for someone who came to the settings on their own", () => {
  address.query = "";
  const { container } = show({});
  expect(container).toBeEmptyDOMElement();
});
