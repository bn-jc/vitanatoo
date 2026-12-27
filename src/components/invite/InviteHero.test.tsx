import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import InviteHero from "./InviteHero";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { getTemplate } from "@/lib/templates";
import type { Invitation } from "@/lib/invitations";

const f = { heading: "Playfair Display", body: "Outfit" };
const tmpl = getTemplate("festa");
const base = Object.values(DEMO_INVITATIONS).find((i) => i.type === "birthday")!;
const show = (extra: Partial<Invitation>) =>
  render(<InviteHero inv={{ ...base, ...extra }} tmpl={tmpl} s={{ photoShape: "circle", borderStyle: "none" }} c={tmpl.colors} f={f} formatDate={() => ""} scrollToNext={() => {}} hidePortrait />);

describe("<InviteHero /> line breaks", () => {
  it("keeps one-line hosts beside «Com carinho,»", () => {
    show({ hostsLine: "Os pais da Ayla" });
    expect(screen.getByText(/^Com carinho/).textContent).toBe("Com carinho, Os pais da Ayla");
  });

  it("puts hosts written on several lines under it, with their breaks", () => {
    show({ hostsLine: "Be&Jú\nMatlombe" });
    const line = screen.getByText(/^Com carinho/);
    expect(line.textContent).toBe("Com carinho,\nBe&Jú\nMatlombe");
    expect(line).toHaveStyle({ whiteSpace: "pre-line" });
  });

  it("keeps the welcome message's breaks", () => {
    show({ message: "Venha\ncelebrar\n" });
    const message = screen.getByText(/Venha/);
    expect(message.textContent).toBe("“Venha\ncelebrar”");
    expect(message).toHaveStyle({ whiteSpace: "pre-line" });
  });
});
