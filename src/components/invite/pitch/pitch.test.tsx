// @vitest-environment jsdom
import type { ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { contrastRatio } from "@/lib/contrast";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { InviteFonts } from "@/lib/invitations";
import { resolveInviteColors } from "@/lib/invite-colors";
import { getTemplate } from "@/lib/templates";
import PenaltyCover from "../splash/PenaltyCover";
import { onGrass, onShirt, shirtColour, shirtName } from "./football";
import MatchProgramme from "./MatchProgramme";
import PitchWelcome from "./PitchWelcome";

const inv = DEMO_INVITATIONS["demo-futebol"];
const tmpl = getTemplate("futebol");
const c = resolveInviteColors(inv, tmpl, "light");
const f = tmpl.fonts as InviteFonts;
const formatDate = () => "24 de julho de 2027";

afterEach(cleanup);

const cover = (over: object, shooting = false) => {
  const props = { inv: { ...inv, ...over }, c, f, theme: "light", whiteInk: false, addressee: "", partySize: null, firstName: "Ivandro", secondName: "", handleOpenInvite: () => {}, sanitizeText: (t?: string | null, d = "") => t || d, formatDate, shooting };
  return render(<PenaltyCover {...(props as unknown as ComponentProps<typeof PenaltyCover>)} />);
};

describe("the Futebol template", () => {
  it("keeps the team's colour as picked in both themes, with lettering that reads on it", () => {
    for (const primary of ["#FFD400", "#FFFFFF", "#0A7A3F", "#D01020", "#F47A20", "#111111"]) {
      for (const theme of ["light", "dark"] as const) {
        const team = shirtColour(resolveInviteColors({ customColors: { primary } }, tmpl, theme));
        expect(team).toBe(primary);
        expect(contrastRatio(onShirt(team), team)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("writes the answer in chalk on the grass, in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const g = onGrass(resolveInviteColors(inv, tmpl, theme));
      for (const ink of [g.text, g.muted, g.primary]) expect(contrastRatio(ink, g.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(g.onPrimary!, g.primary)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("gives no other template a team colour", () => {
    expect(resolveInviteColors({}, getTemplate("otaku"), "light")).not.toHaveProperty("team");
  });

  it("puts a name on the shirt that can be read", () => {
    expect(shirtName("Ivandro")).toBe("Ivandro");
    expect(shirtName("Ana Beatriz")).toBe("Ana Beatriz");
    expect(shirtName("Bartolomeu-Emanuel Chissano")).toBe("Bartolomeu");
  });

  it("says the age on the cover, and the goal once the penalty is taken", () => {
    cover({});
    expect(screen.getByRole("heading", { name: "Ivandro" })).toBeInTheDocument();
    expect(screen.getByText("faz 8 anos")).toBeInTheDocument();
    expect(screen.queryByText("GOLO!")).not.toBeInTheDocument();
    cleanup();
    cover({ honoreeAge: 1 }, true);
    expect(screen.getByText("faz 1 ano")).toBeInTheDocument();
    expect(screen.getByText("GOLO!")).toBeInTheDocument();
  });

  it("wears a ball in place of the number when the age isn't known", () => {
    const props = { inv: { ...inv, splashImage: "", honoreeAge: null }, c, f, formatDate };
    render(<PitchWelcome {...(props as unknown as ComponentProps<typeof PitchWelcome>)} />);
    expect(screen.getByRole("heading", { name: "Ivandro" })).toBeInTheDocument();
    expect(screen.getByTestId("ball")).toBeInTheDocument();
  });

  it("puts every moment on the board", () => {
    render(<MatchProgramme items={inv.programItems} c={c} f={f} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });
});
