import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import HeroWhatsAppMessage, { HERO_DEMO_SLUG, heroInviteMessage } from "./HeroWhatsAppMessage";
import { getDemoInvitation } from "@/lib/demo-invitations";
import { inviteTemplate, TEMPLATE_BODIES } from "@/lib/whatsapp-templates";

describe("<HeroWhatsAppMessage />", () => {
  it("shows the approved invitation template, filled from the demo it links to", () => {
    const message = heroInviteMessage();
    expect(message).toBe(inviteTemplate(getDemoInvitation(HERO_DEMO_SLUG)!, { id: "hero", name: "Ana Silva", slug: "ana-silva", count: 2 }, `/${HERO_DEMO_SLUG}`).preview);
    // Every fixed line of the template body is in it: nothing paraphrased.
    for (const line of TEMPLATE_BODIES.invite.split("\n").filter((l) => l && !l.includes("{{"))) {
      expect(message).toContain(line);
    }
    expect(message).toMatch(/^Estimado\(a\) Ana Silva,/);
    expect(message).not.toContain("{{");
  });

  it("is one link to the demo, with the demo's own image as the header", () => {
    const { container } = render(<HeroWhatsAppMessage />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", `/${HERO_DEMO_SLUG}`);
    expect(link.getAttribute("aria-label")).toMatch(/WhatsApp/);
    expect(container.querySelector("img")?.getAttribute("src")).toContain(`/og/${HERO_DEMO_SLUG}`);
  });
});
