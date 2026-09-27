import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import RecentActivity, { getRecentActivity } from "./RecentActivity";
import type { Guest, Message } from "@/lib/invitations";

const guest = (id: string, status: Guest["status"], respondedAt: string | null, count = 1) =>
  ({ id, invitationId: "inv1", name: `Guest ${id}`, status, count, respondedAt }) as Guest;
const message = (id: string, createdAt: string, approved = true) =>
  ({ id, invitationId: "inv1", author: `Author ${id}`, content: `Parabéns ${id}!`, createdAt, approved }) as Message;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-10-01T12:00:00.000Z"));
});
afterEach(() => vi.useRealTimers());

describe("getRecentActivity", () => {
  it("merges guest-answered RSVPs and messages, newest first", () => {
    const items = getRecentActivity(
      [guest("a", "CONFIRMED", "2026-10-01T10:00:00.000Z"), guest("b", "DECLINED", "2026-09-30T10:00:00.000Z")],
      [message("m", "2026-10-01T11:00:00.000Z")],
    );
    expect(items.map(i => i.id)).toEqual(["m-m", "g-a", "g-b"]);
  });

  it("skips guests who never answered themselves or are back to pending", () => {
    const items = getRecentActivity(
      [guest("owner-set", "CONFIRMED", null), guest("reset", "PENDING", "2026-10-01T10:00:00.000Z")],
      [],
    );
    expect(items).toEqual([]);
  });

  it("caps the list", () => {
    const msgs = Array.from({ length: 10 }, (_, i) => message(String(i), `2026-09-2${i}T10:00:00.000Z`));
    expect(getRecentActivity([], msgs)).toHaveLength(6);
  });
});

describe("<RecentActivity />", () => {
  it("describes each kind of activity with a relative time", () => {
    render(
      <RecentActivity
        guests={[guest("a", "CONFIRMED", "2026-10-01T10:00:00.000Z", 3), guest("b", "DECLINED", "2026-09-30T11:00:00.000Z")]}
        messages={[message("m", "2026-10-01T11:55:00.000Z")]}
      />,
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Author m deixou uma mensagem no mural");
    expect(rows[0]).toHaveTextContent("“Parabéns m!”");
    expect(within(rows[0]).getByText("há 5 min")).toBeInTheDocument();
    expect(rows[1]).toHaveTextContent("Guest a confirmou presença · 3 pessoas");
    expect(within(rows[1]).getByText("há 2h")).toBeInTheDocument();
    expect(rows[2]).toHaveTextContent("Guest b não vai poder ir");
    expect(within(rows[2]).getByText("ontem")).toBeInTheDocument();
  });

  it("flags messages awaiting moderation only when moderation is on", () => {
    const msgs = [message("m", "2026-10-01T11:00:00.000Z", false)];
    const { rerender } = render(<RecentActivity guests={[]} messages={msgs} requireMessageModeration />);
    expect(screen.getByText("Por aprovar")).toBeInTheDocument();
    rerender(<RecentActivity guests={[]} messages={msgs} requireMessageModeration={false} />);
    expect(screen.queryByText("Por aprovar")).not.toBeInTheDocument();
  });

  it("shows an empty state", () => {
    render(<RecentActivity guests={[guest("a", "CONFIRMED", null)]} messages={[]} />);
    expect(screen.getByText(/Ainda sem atividade/)).toBeInTheDocument();
  });

  it("links to the Mural when the guestbook is on, counting every message awaiting approval", () => {
    // 8 messages, only the newest 6 are listed; 2 unapproved, one of them outside the list.
    const msgs = Array.from({ length: 8 }, (_, i) => message(String(i), `2026-09-2${i}T10:00:00.000Z`, i !== 0 && i !== 7));
    render(<RecentActivity guests={[]} messages={msgs} requireMessageModeration muralHref="/dashboard/inv1/messages" />);
    const link = screen.getByRole("link", { name: /Ver Mural/ });
    expect(link).toHaveAttribute("href", "/dashboard/inv1/messages");
    expect(link).toHaveTextContent("2 por aprovar");
  });

  it("has no Mural link when the guestbook is off, and no count without moderation", () => {
    const msgs = [message("m", "2026-10-01T11:00:00.000Z", false)];
    const { rerender } = render(<RecentActivity guests={[]} messages={msgs} requireMessageModeration />);
    expect(screen.queryByRole("link", { name: /Ver Mural/ })).not.toBeInTheDocument();
    rerender(<RecentActivity guests={[]} messages={msgs} muralHref="/dashboard/inv1/messages" />);
    expect(screen.getByRole("link", { name: "Ver Mural" })).toBeInTheDocument();
  });
});
