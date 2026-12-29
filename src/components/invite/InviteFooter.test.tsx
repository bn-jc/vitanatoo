import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const trackInviteFeature = vi.fn();
vi.mock("@/lib/posthog-client", () => ({
  trackInviteFeature: (...args: unknown[]) => trackInviteFeature(...args),
}));

import InviteFooter from "./InviteFooter";

const colors = { primary: "#C9A96E", secondary: "#000000", bg: "#FFFFFF", card: "#F5F5F5", text: "#111111", muted: "#666666" };

beforeEach(() => {
  trackInviteFeature.mockClear();
});

describe("<InviteFooter />", () => {
  it("links a real invitation to the brand site, tagged with the couple's hostname", () => {
    render(<InviteFooter colors={colors} source="invite" />);

    const credit = screen.getByRole("link", { name: /Convite criado com Vitana\.rsvp/ });
    const cta = screen.getByRole("link", { name: /Quero um convite assim/ });
    const expected = `https://vitana.rsvp/?utm_source=invite&utm_medium=referral&utm_campaign=${window.location.hostname}`;
    expect(credit).toHaveAttribute("href", expected);
    expect(cta).toHaveAttribute("href", expected);
    expect(credit).toHaveAttribute("target", "_blank");
  });

  it("tags demos as demo, without a campaign", () => {
    render(<InviteFooter colors={colors} source="demo" />);

    expect(screen.getByRole("link", { name: /Quero um convite assim/ })).toHaveAttribute(
      "href",
      "https://vitana.rsvp/?utm_source=demo&utm_medium=referral"
    );
  });

  it("has no links on the invitation someone is still making", () => {
    render(<InviteFooter colors={colors} source="invite" plain />);
    expect(screen.getByText("Vitana.rsvp")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("records the click with the invite's tracking context", () => {
    const tracking = { eventSlug: "sabado", guestSlug: "maria-silva", guestName: "Maria Silva" };
    render(<InviteFooter colors={colors} source="invite" tracking={tracking} />);

    fireEvent.click(screen.getByRole("link", { name: /Quero um convite assim/ }));
    expect(trackInviteFeature).toHaveBeenCalledWith("vitana_credit", "click", tracking, { source: "invite" });
  });
});
