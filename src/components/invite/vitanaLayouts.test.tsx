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
import RsvpSection from "./RsvpSection";
import type { InviteLayout } from "@/lib/layouts";
import RsvpProps from "./RsvpProps";
import ThreadProgramme from "./thread/ThreadProgramme";
import { creamColour, iceColour } from "./candles/cake";
import { contrastRatio } from "@/lib/contrast";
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

  it("marks the day with a thing from each world, never the hand-drawn ring", () => {
    for (const layout of ["thread", "candles", "panels", "pitch"] as const) {
      const { container } = render(<InviteLayoutContext.Provider value={layout}><CalendarDate date="2027-11-20" c={c} f={f} birthday={layout !== "thread"} /></InviteLayoutContext.Provider>);
      expect(container.querySelector("[aria-current=date] [data-testid=day-mark]"), layout).not.toBeNull();
    }
  });

  it("puts the ball in the net only once the guest confirms", () => {
    const ball = (confirmed: boolean) => render(<InviteLayoutContext.Provider value="pitch"><RsvpProps c={c} confirmed={confirmed} /></InviteLayoutContext.Provider>).container.querySelector<HTMLElement>(".answer-ball")!;
    expect(ball(false).style.transform).toBe("");
    expect(ball(true).style.transform).not.toBe("");
  });

  it("keeps the cake's border readable on its icing, whatever the theme's pink", () => {
    for (const primary of ["#CA1640", "#F5708F", "#1238C9", "#FFD400"]) expect(contrastRatio(creamColour({ primary }), iceColour({ primary })), primary).toBeGreaterThan(3);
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
    expect(seen(<ThreadProgramme items={items} c={c} f={f} />, "moment-beads")).toBe(items.length);
    expect(seen(<CakeProgramme items={items} c={c} f={f} />, "cloth-band")).toBe(items.length);
    expect(seen(<ScenesProgramme items={items} c={c} f={f} />, "cloth-tone")).toBe(1);
    expect(seen(<ScenesProgramme items={items.slice(0, 1)} c={c} f={f} />, "cloth-tone")).toBe(1);
    const pitch = { inv: DEMO_INVITATIONS["demo-futebol"], c, f, welcomeText: "", formatDate: () => "" };
    expect(seen(<PitchWelcome {...(pitch as unknown as ComponentProps<typeof PitchWelcome>)} />, "supporters")).toBe(1);
  });

  it("answers back in the card's title once the guest did, and leaves every older layout's as it was", () => {
    const title = (layout: InviteLayout, rsvpDone: boolean, rsvpStatus: "CONFIRMED" | "DECLINED" | null) => {
      const props = { inv: { ...birthday, rsvpTitle: "Podemos contar consigo?" }, c, f, rsvpDone, rsvpStatus, setRsvpDone: vi.fn(), handleRSVP: vi.fn(), isRsvpDeadlinePassed: () => false, getRsvpDeadlineText: () => "", renderScrollButton: () => null };
      const { container } = render(<InviteLayoutContext.Provider value={layout}><RsvpSection {...(props as unknown as ComponentProps<typeof RsvpSection>)} /></InviteLayoutContext.Provider>);
      const card = container.querySelector("#rsvp-card")!;
      return [card.querySelector("h2")!.textContent, card.getAttribute("data-answer")];
    };
    for (const layout of ["thread", "candles", "panels", "pitch", "toybox", "trail", "cloth", "vinyl"] as const) {
      expect(title(layout, false, null)[0], layout).toBe("Podemos contar consigo?");
      expect(title(layout, true, "CONFIRMED")[0], layout).not.toMatch(/\?|falta/);
      expect(title(layout, true, "DECLINED"), layout).toEqual(["Vamos sentir a sua falta", "DECLINED"]);
    }
    for (const layout of ["classic", "card", "regal", "magazine"] as const) expect(title(layout, true, "DECLINED")[0], layout).toBe("Podemos contar consigo?");
  });

  it("says in words how old they turn, next to the number on the shirt", () => {
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    const turns = (honoreeAge: number | null) => {
      const props = { inv: { ...DEMO_INVITATIONS["demo-futebol"], honoreeAge }, c, f, welcomeText: "", formatDate: () => "" };
      return render(<PitchWelcome {...(props as unknown as ComponentProps<typeof PitchWelcome>)} />).container.querySelector("[data-testid=turns]")?.textContent;
    };
    expect(turns(8)).toBe("Faz 8 anos");
    expect(turns(1)).toBe("Faz 1 ano");
    expect(turns(null)).toBeUndefined();
  });

  it("keeps the guest's slice, with a flag in it once they confirm", () => {
    const flag = (confirmed: boolean) => render(<InviteLayoutContext.Provider value="candles"><RsvpProps c={c} confirmed={confirmed} /></InviteLayoutContext.Provider>).container.querySelector(".slice-flag");
    expect(flag(false)).toBeNull();
    expect(flag(true)).not.toBeNull();
  });
});
