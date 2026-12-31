// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import type { InviteColors, InviteFonts } from "@/lib/invitations";
import CalendarDate from "./CalendarDate";
import SectionTitle from "./SectionTitle";
import CakeProgramme from "./candles/CakeProgramme";
import ScenesProgramme from "./panels/ScenesProgramme";
import PitchWelcome from "./pitch/PitchWelcome";
import ThreadPanel from "./thread/ThreadPanel";
import CandlesWelcome from "./candles/CandlesWelcome";
import { InviteLayoutContext } from "./InviteLayoutContext";
import type { ComponentProps } from "react";

const c = { primary: "#CA1640", secondary: "#F9DCE3", accent: "#8F1130", bg: "#fff", card: "#fff", text: "#111", muted: "#555" } as InviteColors;
const f = { heading: "Playfair Display", body: "Outfit" } as InviteFonts;
const birthday = DEMO_INVITATIONS["demo-vitana-aniversarios"];

const welcome = (over: object) => {
  const props = { inv: { ...birthday, ...over }, c, f, welcomeText: "", formatDate: () => "" };
  return render(<CandlesWelcome {...(props as unknown as ComponentProps<typeof CandlesWelcome>)} />).container;
};

describe("Vitana's own layouts", () => {
  it("keeps the candles out once the guest blew them on the cover", () => {
    expect(welcome({}).querySelector(".candle-flame")).toBeNull();
  });

  it("lights them when another cover opened the invitation", () => {
    expect(welcome({ splashStyle: "hero" }).querySelector(".candle-flame")).not.toBeNull();
  });

  it("draws the wedding calendar without handwriting only in the thread layout", () => {
    const draw = (layout: "thread" | "classic") =>
      render(<InviteLayoutContext.Provider value={layout}><CalendarDate date="2027-11-20" c={c} f={f} /></InviteLayoutContext.Provider>).container.innerHTML;
    expect(draw("thread")).not.toMatch(/Great Vibes|Caveat/);
    expect(draw("classic")).toMatch(/Great Vibes/);
  });

  it("puts the heart on the answer's title only", () => {
    const draw = (tied?: boolean) =>
      render(<InviteLayoutContext.Provider value="thread"><SectionTitle title="X" colors={c} fonts={f} tied={tied} /></InviteLayoutContext.Provider>).container;
    expect(draw().querySelector("svg")).toBeNull();
    expect(draw(false).querySelector("svg")).not.toBeNull();
  });

  it("has something of Mozambique in each world's own drawing", () => {
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    const items = birthday.programItems!;
    const seen = (node: React.ReactElement, id: string) => render(node).container.querySelectorAll(`[data-testid=${id}]`).length;
    expect(seen(<ThreadPanel c={c} f={f} />, "beads")).toBe(1);
    expect(seen(<CakeProgramme items={items} c={c} f={f} />, "cloth-band")).toBe(items.length);
    expect(seen(<ScenesProgramme items={items} c={c} f={f} />, "cloth-tone")).toBe(1);
    const pitch = { inv: DEMO_INVITATIONS["demo-futebol"], c, f, welcomeText: "", formatDate: () => "" };
    expect(seen(<PitchWelcome {...(pitch as unknown as ComponentProps<typeof PitchWelcome>)} />, "supporters")).toBe(1);
  });
});
