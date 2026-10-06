import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import NextStepCard, { getNextStep } from "./NextStepCard";
import type { Guest, Invitation } from "@/lib/invitations";

const guest = (overrides: Partial<Guest> = {}) =>
  ({ id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides }) as Guest;
const draft = { id: "inv1", status: "DRAFT" } as Invitation;
const published = { id: "inv1", status: "PUBLISHED" } as Invitation;

describe("getNextStep", () => {
  it("asks for guests first, even before publishing", () => {
    expect(getNextStep(draft, [])).toEqual({ kind: "add-guests" });
  });

  it("then asks to publish, since guest links don't open in a draft", () => {
    expect(getNextStep(draft, [guest()])).toEqual({ kind: "publish" });
  });

  it("then counts the invites still to send", () => {
    expect(getNextStep(published, [guest(), guest({ id: "g2" })])).toEqual({ kind: "send-invites", count: 2 });
  });

  it("has nothing left once everyone was sent theirs", () => {
    expect(getNextStep(published, [guest({ lastMessageStatus: "SENT" })])).toBeNull();
  });
});

describe("<NextStepCard />", () => {
  it("publishes from the card", () => {
    const onPublish = vi.fn();
    render(<NextStepCard inv={draft} guests={[guest()]} id="inv1" onPublish={onPublish} />);
    fireEvent.click(screen.getByRole("button", { name: "Publicar convite" }));
    expect(onPublish).toHaveBeenCalled();
  });

  it("links to the Messages tab to send invites", () => {
    render(<NextStepCard inv={published} guests={[guest()]} id="inv1" onPublish={vi.fn()} />);
    expect(screen.getByRole("link", { name: /Enviar convites/ })).toHaveAttribute("href", "/dashboard/inv1/guests?section=broadcast");
  });
});
