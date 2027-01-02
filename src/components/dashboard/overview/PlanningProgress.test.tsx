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
    expect(screen.getByText(/faltam 13 dias/)).toBeInTheDocument(); // until the end of 20 April, Maputo
    expect(screen.getByText("20 de abril de 2027")).toBeInTheDocument();
    expect(screen.queryByText(/dias antes do casamento/)).not.toBeInTheDocument();
  });

  it("says when today is the last day to answer", () => {
    render(<PlanningProgress id="inv1" inv={inv({ rsvpDeadlineDate: "2027-04-08T00:00:00.000Z" })} guests={[]} />);
    expect(screen.getByText(/hoje é o último dia/)).toBeInTheDocument();
  });

  it("labels the 7-days-before-the-event default", () => {
    render(<PlanningProgress id="inv1" inv={inv()} guests={[]} />);
    expect(screen.getByText(/faltam 17 dias/)).toBeInTheDocument();
    expect(screen.getByText(/7 dias antes do casamento/)).toBeInTheDocument();
  });

  it("says answers are closed once the deadline has passed", () => {
    render(<PlanningProgress id="inv1" inv={inv({ rsvpDeadlineDate: "2027-04-01T00:00:00.000Z" })} guests={[guest("PENDING", 2)]} />);
    expect(screen.getByText(/Respostas fechadas a/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver quem falta responder" })).toHaveAttribute("href", "/dashboard/inv1/guests?filter=PENDING");
  });

  it("links to who is missing on the filtered guest list", () => {
    render(<PlanningProgress id="inv1" inv={inv()} guests={[guest("PENDING", 3), guest("PENDING", 1), guest("CONFIRMED", 2)]} />);
    expect(screen.getByRole("link", { name: "Ver quem falta responder" })).toHaveAttribute("href", "/dashboard/inv1/guests?filter=PENDING");
  });

  it("shows no deadline row without an event date or deadline", () => {
    render(<PlanningProgress id="inv1" inv={inv({ eventDate: undefined })} guests={[]} />);
    expect(screen.queryByText(/Prazo/)).not.toBeInTheDocument();
    expect(screen.queryByText(/encerrado/)).not.toBeInTheDocument();
  });
});

describe("<PlanningProgress /> invites", () => {
  const g = (id: string, status: Guest["status"], lastMessageStatus: Guest["lastMessageStatus"] = null) =>
    ({ id, name: id, status, count: 1, lastMessageStatus }) as Guest;

  it("counts guests not yet messaged and links to the Messages tab", () => {
    render(
      <PlanningProgress
        id="inv1"
        inv={inv()}
        guests={[g("a", "PENDING"), g("b", "PENDING"), g("c", "PENDING", "SENT"), g("d", "CONFIRMED")]}
      />,
    );
    expect(screen.getByText("2/4 enviados")).toBeInTheDocument();
    expect(screen.getByText("2 convidados ainda não receberam o convite.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Enviar convites" })).toHaveAttribute("href", "/dashboard/inv1/guests?section=broadcast");
  });

  it("calls out failed sends", () => {
    render(<PlanningProgress id="inv1" inv={inv()} guests={[g("a", "PENDING", "FAILED"), g("b", "PENDING", "SENT")]} />);
    expect(screen.getByText("1/2 enviados")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1 envio falhou" })).toHaveAttribute("href", "/dashboard/inv1/guests?section=broadcast&lista=falharam");
  });

  it("says everyone has been invited, with no link, when nothing is left", () => {
    render(<PlanningProgress id="inv1" inv={inv()} guests={[g("a", "PENDING", "SENT"), g("b", "DECLINED")]} />);
    expect(screen.getByText("Todos os convidados já receberam o convite.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Enviar convites|Ver mensagens/ })).not.toBeInTheDocument();
  });
});
