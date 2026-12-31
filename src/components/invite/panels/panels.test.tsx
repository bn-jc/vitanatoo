// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import { getTemplate } from "@/lib/templates";
import SlashCover from "../splash/SlashCover";
import { mangaRows } from "./MangaGallery";
import PanelsWelcome from "./PanelsWelcome";
import ScenesProgramme from "./ScenesProgramme";

const inv = DEMO_INVITATIONS["demo-otaku"];
const c = getTemplate("otaku").colors as InviteColors;
const f = getTemplate("otaku").fonts as InviteFonts;
const formatDate = () => "25 de setembro de 2027";

afterEach(cleanup);

const cover = (over: object, cutting = false) => {
  const props = { inv: { ...inv, ...over }, c, f, theme: "light", whiteInk: false, addressee: "", partySize: null, firstName: "Yuran", secondName: "", handleOpenInvite: () => {}, sanitizeText: (t?: string | null, d = "") => t || d, formatDate, cutting };
  return render(<SlashCover {...(props as unknown as ComponentProps<typeof SlashCover>)} />);
};

describe("the Otaku template", () => {
  it("numbers the volume with the age, said in words too", () => {
    cover({});
    expect(screen.getByRole("heading", { name: /Yuran.*18 anos/ })).toBeInTheDocument();
    expect(screen.getByText("Volume")).toBeInTheDocument();
  });

  it("has a cover without a photo or an age", () => {
    cover({ splashImage: "", honoreeAge: null });
    expect(screen.getByText("Y")).toBeInTheDocument();
    expect(screen.queryByText("Volume")).not.toBeInTheDocument();
  });

  it("hides the second half of the cut cover from screen readers", () => {
    cover({}, true);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("opens on a page that works without a photo or an age", () => {
    const props = { inv: { ...inv, splashImage: "", honoreeAge: null }, c, f, formatDate };
    render(<PanelsWelcome {...(props as unknown as ComponentProps<typeof PanelsWelcome>)} />);
    expect(screen.getByText("É festa!")).toBeInTheDocument();
    // The calendar right below already says the date.
    expect(screen.queryByText("Setembro")).not.toBeInTheDocument();
    cleanup();
    render(<PanelsWelcome {...({ ...props, inv: { ...props.inv, dateStyle: "text" } } as unknown as ComponentProps<typeof PanelsWelcome>)} />);
    expect(screen.getByText("Setembro")).toBeInTheDocument();
  });

  it("gives every moment its own frame", () => {
    render(<ScenesProgramme items={inv.programItems} c={c} f={f} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("lays any number of photos out, in order, with none missing", () => {
    expect(mangaRows(2)).toEqual([[0, 1]]);
    expect(mangaRows(5)).toEqual([[0], [1, 2], [3, 4]]);
    for (let n = 0; n < 12; n++) expect(mangaRows(n).flat()).toEqual(Array.from({ length: n }, (_, i) => i));
  });
});
