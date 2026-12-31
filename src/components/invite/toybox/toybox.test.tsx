// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { InviteFonts } from "@/lib/invitations";
import { resolveInviteColors } from "@/lib/invite-colors";
import { getTemplate } from "@/lib/templates";
import BowCover from "../splash/BowCover";
import BoothGallery from "./BoothGallery";
import BoxWelcome from "./BoxWelcome";
import WardrobeProgramme from "./WardrobeProgramme";
import { WHITE, boxColour, onBox } from "./doll";

const inv = DEMO_INVITATIONS["demo-boneca"];
const tmpl = getTemplate("boneca");
const c = resolveInviteColors(inv, tmpl, "light");
const f = tmpl.fonts as InviteFonts;
const formatDate = () => "21 de agosto de 2027";

afterEach(cleanup);

const cover = (over: object, untying = false) => {
  const props = { inv: { ...inv, ...over }, c, f, theme: "light", whiteInk: false, addressee: "", partySize: null, firstName: "Kiara", secondName: "", handleOpenInvite: () => {}, sanitizeText: (t?: string | null, d = "") => t || d, formatDate, untying };
  return render(<BowCover {...(props as unknown as ComponentProps<typeof BowCover>)} />);
};
const welcome = (over: object) => {
  const props = { inv: { ...inv, ...over }, c, f, guest: null, layout: "toybox", formatDate, sanitizeText: (t?: string | null, d = "") => t || d };
  return render(<BoxWelcome {...(props as unknown as ComponentProps<typeof BoxWelcome>)} />);
};

describe("the Boneca template", () => {
  it("prints on the box in white that reads, whatever colour is chosen, in both themes", () => {
    for (const primary of ["#CC1862", "#FFD400", "#FFFFFF", "#8AD0F0", "#111111"]) {
      for (const theme of ["light", "dark"] as const) {
        const page = resolveInviteColors({ ...inv, customColors: { primary } }, tmpl, theme);
        expect(contrastRatio(WHITE, boxColour(page))).toBeGreaterThanOrEqual(4.5);
        const tag = onBox(page);
        expect(contrastRatio(tag.text, tag.card)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(tag.onPrimary!, tag.primary)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("ties the cover with a bow, undone by the tap", () => {
    cover({});
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kiara, 7 anos");
    expect(screen.getByRole("button", { name: "Puxar o laço" })).toBeInTheDocument();
    expect(screen.getByTestId("bow")).not.toHaveClass("bow-off");
    cleanup();
    cover({}, true);
    expect(screen.getByTestId("bow")).toHaveClass("bow-off");
  });

  it("says nothing it doesn't know, without a photo, an age, a date or a place", () => {
    const { container } = welcome({ splashImage: "", honoreeAge: null, eventDate: "", location: "" });
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe("KiaraÉ dia de festa!");
    cleanup();
    cover({ splashImage: "", honoreeAge: null });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Kiara$/);
  });

  it("puts the age, the day and the place in the tray", () => {
    const { container } = welcome({});
    expect(container).toHaveTextContent("7anos");
    expect(container).toHaveTextContent("21de agosto");
    expect(container).toHaveTextContent("Sommerschield, Maputo");
  });

  it("hangs an outfit for every moment, however many", () => {
    const items = Array.from({ length: 6 }, (_, i) => ({ id: String(i), time: "15:00", title: `Momento ${i}`, location: "" }));
    render(<WardrobeProgramme items={items} c={c} f={f} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    expect(screen.getAllByTestId("outfit")).toHaveLength(6);
  });

  it("reads the photo strips across, and gives one photo one strip", () => {
    const seen: number[] = [];
    const photoProps = (i: number) => { seen.push(i); return {}; };
    const { container } = render(<BoothGallery images={inv.galleryImages!} c={c} photoProps={photoProps} />);
    expect(container.querySelectorAll(".booth-strip")).toHaveLength(2);
    expect(seen).toEqual([0, 2, 1, 3]);
    cleanup();
    expect(render(<BoothGallery images={inv.galleryImages!.slice(0, 1)} c={c} photoProps={() => ({})} />).container.querySelectorAll(".booth-strip")).toHaveLength(1);
  });
});
