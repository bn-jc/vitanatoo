// @vitest-environment jsdom
import type { ComponentType } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { InviteFonts } from "@/lib/invitations";
import { resolveInviteColors } from "@/lib/invite-colors";
import { getTemplate } from "@/lib/templates";
import { InviteLayoutContext } from "./InviteLayoutContext";
import { dayMark } from "./DayMark";
import RsvpProps from "./RsvpProps";
import { WHITE, boldColour, lineColour, onBold } from "./bold";
import ClothProgramme from "./cloth/ClothProgramme";
import ClothWelcome from "./cloth/ClothWelcome";
import PatchworkGallery from "./cloth/PatchworkGallery";
import BinocularsCover from "./splash/BinocularsCover";
import RecordCover from "./splash/RecordCover";
import WrapCover from "./splash/WrapCover";
import TrailProgramme from "./trail/TrailProgramme";
import TrailWelcome from "./trail/TrailWelcome";
import PlaqueWelcome from "./vinyl/PlaqueWelcome";
import TracklistProgramme from "./vinyl/TracklistProgramme";

afterEach(cleanup);
const formatDate = (d: string) => (d ? "12 de junho de 2027" : "");

/** Draws one of the three templates' covers or opening screens on its demo. */
function draw(id: string, Part: ComponentType<never>, over: object = {}, extra: object = {}) {
  const demo = DEMO_INVITATIONS[`demo-${id}`];
  const tmpl = getTemplate(id);
  const props = { inv: { ...demo, ...over }, c: resolveInviteColors(demo, tmpl, "light"), f: tmpl.fonts as InviteFonts, theme: "light", guest: null, addressee: "", partySize: null, firstName: "Constantino", secondName: "Bernardette", handleOpenInvite: () => {}, sanitizeText: (t?: string | null, d = "") => t || d, formatDate, ...extra };
  const Any = Part as ComponentType<object>;
  return render(<Any {...props} />);
}
const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: String(i), time: "15:00", title: `Momento ${i}`, location: "" }));

describe("Safari, Capulana and Disco de Ouro", () => {
  it("read in white on their colour, whatever colour is chosen, in both themes", () => {
    for (const id of ["safari", "nossa-capulana", "disco-de-ouro"]) for (const primary of ["", "#FFD400", "#FFFFFF", "#8AD0F0", "#111111"]) for (const theme of ["light", "dark"] as const) {
      const page = resolveInviteColors({ ...DEMO_INVITATIONS[`demo-${id}`], customColors: { primary } }, getTemplate(id), theme);
      expect(contrastRatio(WHITE, boldColour(page)), `${id} ${primary} ${theme}`).toBeGreaterThanOrEqual(4.5);
      const card = onBold(page, "#1B1712");
      expect(contrastRatio(card.text, card.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(card.onPrimary!, card.primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("looks closer, on the tap, at whoever is in the binoculars, or the lion without a photo", () => {
    const { container } = draw("safari", BinocularsCover, {}, { focusing: true });
    expect(container.querySelector(".lens-close img")).toBeInTheDocument();
    cleanup();
    draw("safari", BinocularsCover, { splashImage: "" }, { focusing: false });
    expect(screen.getByTestId("animal")).toBeInTheDocument();
  });

  it("says nothing on the signpost it doesn't know", () => {
    expect(draw("safari", TrailWelcome, { splashImage: "", honoreeAge: null, eventDate: "" }).container.textContent!.replace(/\s+/g, " ").replace(/^Milton \s*/, "Milton")).toBe("MiltonÉ dia de festa!");
    cleanup();
    expect(draw("safari", TrailWelcome, { honoreeAge: 1 }).container.textContent).toBe("Milton1 ano12 de junho de 2027");
  });

  it("has an animal at every stop, a print for every moment and a number for every track", () => {
    const [c, f] = [resolveInviteColors(DEMO_INVITATIONS["demo-safari"], getTemplate("safari"), "light"), getTemplate("safari").fonts as InviteFonts];
    render(<TrailProgramme items={items(6)} c={c} f={f} />);
    expect(screen.getAllByTestId("animal")).toHaveLength(6);
    cleanup();
    render(<ClothProgramme items={items(6)} c={c} f={f} />);
    expect(screen.getAllByTestId("print")).toHaveLength(6);
    cleanup();
    render(<TracklistProgramme items={items(3)} c={c} f={f} />);
    expect(screen.queryByText("Lado B")).toBeNull();
    cleanup();
    render(<TracklistProgramme items={items(5)} c={c} f={f} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByRole("region", { name: "Lado B" })).toHaveTextContent("4Momento 3");
  });

  it("leaves each animal's own tracks to the next stop", () => {
    const tmpl = getTemplate("safari");
    render(<TrailProgramme items={items(4)} c={resolveInviteColors(DEMO_INVITATIONS["demo-safari"], tmpl, "light")} f={tmpl.fonts as InviteFonts} />);
    expect(new Set(screen.getAllByTestId("tracks").map((t) => t.innerHTML.replace(/transform="[^"]*"/g, ""))).size).toBe(3);
  });

  it("comes closer on the opening screen, but not on a photo whose face we don't know", () => {
    expect(draw("safari", TrailWelcome).container.querySelector("img")!.style.transform).toBe("scale(1.5)");
    cleanup();
    expect(draw("safari", TrailWelcome, { splashFocus: null }).container.querySelector("img")!.style.transform).toBe("");
  });

  it("marks the day, draws the lines and frames the answer with each world's own things", () => {
    for (const [id, layout] of [["safari", "trail"], ["nossa-capulana", "cloth"], ["disco-de-ouro", "vinyl"], ["boneca", "toybox"]] as const) for (const theme of ["light", "dark"] as const) {
      const c = resolveInviteColors(DEMO_INVITATIONS[`demo-${id}`], getTemplate(id), theme);
      expect(dayMark(layout, c), id).not.toBeNull();
      expect(contrastRatio(lineColour(c), c.card), `${id} ${theme}`).toBeGreaterThanOrEqual(3);
      const { container } = render(<InviteLayoutContext.Provider value={layout}><RsvpProps c={c} /></InviteLayoutContext.Provider>);
      expect(container.childElementCount, id).toBe(layout === "cloth" ? 0 : 1);
      cleanup();
    }
    expect(dayMark("classic", getTemplate("safari").colors)).toBeNull();
  });

  it("unfolds both cloths, and names the couple once", () => {
    const { container } = draw("nossa-capulana", WrapCover, {}, { unfolding: true });
    expect(container.querySelectorAll(".wrap-left, .wrap-right")).toHaveLength(4);
    expect(screen.getByRole("heading", { level: 1, name: "Constantino & Bernardette" })).toBeInTheDocument();
  });

  it("puts the couple's initials in the medallion without a photo", () => {
    expect(draw("nossa-capulana", ClothWelcome, { splashImage: "" }).container).toHaveTextContent("N&A");
  });

  it("sews a patch beside every photo", () => {
    const demo = DEMO_INVITATIONS["demo-nossa-capulana"];
    const tmpl = getTemplate("nossa-capulana");
    render(<PatchworkGallery images={demo.galleryImages!} c={resolveInviteColors(demo, tmpl, "light")} f={tmpl.fonts as InviteFonts} photoProps={() => ({})} />);
    expect(screen.getByTestId("patchwork-gallery").children).toHaveLength(demo.galleryImages!.length);
  });

  it("puts the needle down on the tap, and engraves only what it knows", () => {
    const { container } = draw("disco-de-ouro", RecordCover, {}, { playing: true });
    expect(container.querySelector(".record-playing")).toBeInTheDocument();
    expect(container.querySelector(".tonearm-down")).toBeInTheDocument();
    cleanup();
    expect(draw("disco-de-ouro", PlaqueWelcome).container).toHaveTextContent("por 40 anos de sucessos");
    cleanup();
    expect(draw("disco-de-ouro", PlaqueWelcome, { honoreeAge: null, splashImage: "" }).container).toHaveTextContent("por uma vida de sucessos");
  });
});
