import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import PlanningProgress from "./PlanningProgress";
import type { Invitation, Guest } from "@/lib/invitations";

const inv = (over: Partial<Invitation> = {}) =>
  ({ id: "inv1", eventDate: "2027-05-01T15:00:00.000Z", showSeating: false, ...over }) as Invitation;

const guest = (status: Guest["status"], count = 1) => ({ id: `${status}-${count}`, name: "X", status, count }) as Guest;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-04-08T12:00:00.000Z"));
});
afterEach(() => vi.useRealTimers());

describe("<PlanningProgress /> RSVP deadline", () => {
  it("shows an explicit deadline with the days left", () => {
    render(<PlanningProgress id="inv1" inv={inv({ rsvpDeadlineDate: "2027-04-20T00:00:00.000Z" })} guests={[]} />);
    expect(screen.getByText(/faltam 12 dias/)).toBeInTheDocument();
    expect(screen.queryByText(/dias antes do casamento/)).not.toBeInTheDocument();
  });

  it("labels the 7-days-before-the-event default", () => {
    render(<PlanningProgress id="inv1" inv={inv()} guests={[]} />);
    expect(screen.getByText(/faltam 17 dias/)).toBeInTheDocument();
    expect(screen.getByText(/7 dias antes do casamento/)).toBeInTheDocument();
  });

  it("says RSVPs are closed once the deadline has passed", () => {
    render(<PlanningProgress id="inv1" inv={inv({ rsvpDeadlineDate: "2027-04-01T00:00:00.000Z" })} guests={[guest("PENDING", 2)]} />);
    expect(screen.getByText(/RSVP encerrado a/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "2 sem resposta" })).toHaveAttribute("href", "/dashboard/inv1/guests?filter=PENDING");
  });

  it("links the pending people count to the filtered guest list", () => {
    render(<PlanningProgress id="inv1" inv={inv()} guests={[guest("PENDING", 3), guest("PENDING", 1), guest("CONFIRMED", 2)]} />);
    expect(screen.getByRole("link", { name: "4 pendentes" })).toHaveAttribute("href", "/dashboard/inv1/guests?filter=PENDING");
  });

  it("shows no deadline row without an event date or deadline", () => {
    render(<PlanningProgress id="inv1" inv={inv({ eventDate: undefined })} guests={[]} />);
    expect(screen.queryByText(/Prazo/)).not.toBeInTheDocument();
    expect(screen.queryByText(/encerrado/)).not.toBeInTheDocument();
  });
});
