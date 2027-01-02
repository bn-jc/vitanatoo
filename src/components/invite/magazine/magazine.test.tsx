import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { InviteLayout } from "@/lib/layouts";
import { InviteLayoutContext } from "../InviteLayoutContext";
import WelcomeHeader from "../WelcomeHeader";
import ProgramSection from "../ProgramSection";
import StorySection from "../StorySection";
import MagazineRegistry from "./MagazineRegistry";

const inv = DEMO_INVITATIONS["demo-revista"];
const c = { primary: "#8E2F3C", secondary: "#8F5F46", bg: "#FAF8F6", card: "#FFFFFF", text: "#1B1718", muted: "#6A6062" };
const f = { heading: "Bodoni Moda", body: "Archivo" };
const within = (layout: InviteLayout, node: React.ReactNode) => render(<InviteLayoutContext.Provider value={layout}>{node}</InviteLayoutContext.Provider>);

describe("magazine layout", () => {
  it("stacks the couple's names on the cover, sized so the longer one fits", () => {
    const cover = (groomName: string) => {
      const { container, unmount } = render(<WelcomeHeader inv={{ ...inv, groomName }} layout="magazine" c={c} f={f} hasParentsDisplay={false} welcomeText="Convidam-vos para o" formatDate={() => "22 de maio de 2027"} onScrollNext={() => {}} />);
      const h1 = container.querySelector("h1")!;
      const result = { lines: [...h1.children].map((s) => s.textContent), size: h1.getAttribute("style")! };
      unmount();
      return result;
    };
    expect(cover("Ivan").lines).toEqual(["Ivan", "& Naira"]);
    const vw = (style: string) => Number(/([\d.]+)vw/.exec(style)![1]);
    // 15 letters at ~0.6em each stay inside the screen.
    expect(vw(cover("Constantinopolo").size) * 0.6 * 15).toBeLessThanOrEqual(89);
    expect(vw(cover("Constantinopolo").size)).toBeLessThan(vw(cover("Ivan").size));
  });

  it("keeps the parents on their own family's side when a name is missing", () => {
    render(<WelcomeHeader inv={{ ...inv, groomFather: "Jorge", brideFather: "", groomMother: "Madalena", brideMother: "Luísa" }} layout="magazine" c={c} f={f} hasParentsDisplay welcomeText="" formatDate={() => ""} onScrollNext={() => {}} />);
    const grid = screen.getByText("Jorge").parentElement!.parentElement!;
    expect([...grid.children].map((cell) => cell.textContent)).toEqual(["Jorge", "", "Madalena", "Luísa"]);
  });

  it("lists the programme with the dress code as its last row, and only in this layout", () => {
    const section = <ProgramSection inv={inv} c={c} f={f} renderScrollButton={() => null} />;
    const { unmount } = within("magazine", section);
    expect(screen.getByTestId("magazine-programme").textContent).toContain("Cocktail ao Pôr do Sol");
    expect(screen.getAllByText("Formal")).toHaveLength(1);
    unmount();
    within("editorial", section);
    expect(screen.queryByTestId("magazine-programme")).toBeNull();
  });

  it("keeps the timeline when the couple chose it", () => {
    within("magazine", <ProgramSection inv={{ ...inv, programStyle: "timeline" }} c={c} f={f} renderScrollButton={() => null} />);
    expect(screen.getByTestId("program-timeline")).toBeTruthy();
    expect(screen.getAllByText("Formal")).toHaveLength(1);
  });

  it("sets the story as an article, without quotation marks", () => {
    const { container } = within("magazine", <StorySection inv={inv} c={c} f={f} renderScrollButton={() => null} />);
    expect(container.querySelector(".mag-dropcap")!.textContent).toBe(inv.storyContent);
  });

  it("copies an account number from a named button", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    render(<MagazineRegistry items={[]} accounts={[{ id: "a1", type: "MPESA", accountHolder: "Naira Langa", accountNumber: "842217064" }]} c={c} f={f} accountName={() => "M-Pesa"} />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar número 842217064" }));
    expect(await screen.findByText("Copiado")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("842217064");
    vi.unstubAllGlobals();
  });
});
