import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import NextStepCard, { getNextStep } from "./NextStepCard";
import type { Guest, Invitation } from "@/lib/invitations";

const guest = (overrides: Partial<Guest> = {}) =>
  ({ id: "g1", name: "Ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", ...overrides }) as Guest;
const draft = { id: "inv1", status: "DRAFT", location: "Maputo" } as Invitation;
const published = { id: "inv1", status: "PUBLISHED", location: "Maputo" } as Invitation;

describe("getNextStep", () => {
  it("asks for the place before anything else, unless put off or already sending", () => {
    const nowhere = { ...published, location: "", programItems: [{ id: "1", time: "15:00", title: "Festa", location: "" }] };
    expect(getNextStep(nowhere, [])).toEqual({ kind: "add-place" });
    expect(getNextStep(nowhere, [], true)).toEqual({ kind: "add-guests" });
    expect(getNextStep(nowhere, [guest(), guest({ id: "g2", lastMessageStatus: "SENT" })])).toEqual({ kind: "send-invites", count: 1 });
    expect(getNextStep({ ...nowhere, programItems: [{ id: "1", time: "", title: "", location: "Igreja" }] }, [])).toEqual({ kind: "add-guests" });
  });

  it("asks for guests first, even before publishing", () => {
    expect(getNextStep(draft, [])).toEqual({ kind: "add-guests" });
  });

  it("then asks to publish, since guest links don't open in a draft", () => {
    expect(getNextStep(draft, [guest()])).toEqual({ kind: "publish" });
  });

  it("then counts the invites still to send", () => {
    expect(getNextStep(published, [guest(), guest({ id: "g2" })])).toEqual({ kind: "send-invites", count: 2 });
  });

  it("then asks for the other guests while there are only a few, unless these are all", () => {
    const sent = guest({ lastMessageStatus: "SENT" });
    expect(getNextStep(published, [sent])).toEqual({ kind: "more-guests", count: 1 });
    expect(getNextStep(published, [sent], false, true)).toBeNull();
    expect(getNextStep({ ...published, eventDate: "2020-01-01T00:00:00.000Z" }, [sent])).toBeNull();
    expect(getNextStep(published, Array.from({ length: 10 }, (_, i) => guest({ id: `g${i}`, lastMessageStatus: "SENT" })))).toBeNull();
  });
});

describe("<NextStepCard />", () => {
  it("publishes from the card", () => {
    const onPublish = vi.fn();
    render(<NextStepCard inv={draft} guests={[guest()]} id="inv1" onPublish={onPublish} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Publicar convite" }));
    expect(onPublish).toHaveBeenCalled();
  });

  it("remembers that these are all the guests", () => {
    localStorage.clear();
    const card = <NextStepCard inv={published} guests={[guest({ lastMessageStatus: "SENT" })]} id="inv1" onPublish={vi.fn()} onSaved={vi.fn()} />;
    const { unmount } = render(card);
    expect(screen.getByRole("link", { name: /Adicionar convidados/ })).toHaveAttribute("href", "/dashboard/inv1/guests");
    fireEvent.click(screen.getByRole("button", { name: "Já são todos" }));
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    unmount();
    render(card);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("links to the Messages tab to send invites", () => {
    render(<NextStepCard inv={published} guests={[guest()]} id="inv1" onPublish={vi.fn()} onSaved={vi.fn()} />);
    expect(screen.getByRole("link", { name: /Enviar convites/ })).toHaveAttribute("href", "/dashboard/inv1/guests?section=broadcast");
  });
});
