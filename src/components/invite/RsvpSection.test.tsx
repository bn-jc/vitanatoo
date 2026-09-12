import type React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RsvpSection from "./RsvpSection";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

type RsvpSectionProps = React.ComponentProps<typeof RsvpSection>;

const colors: InviteColors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts: InviteFonts = { heading: "Serif", body: "Sans" };

function makeInvitation(overrides: Partial<Invitation> = {}): Invitation {
  return { id: "inv1", brideName: "Ana", groomName: "Bruno", isPaid: true, ...overrides } as Invitation;
}

function baseProps(overrides: Partial<RsvpSectionProps> = {}): RsvpSectionProps {
  return {
    inv: makeInvitation(),
    c: colors,
    f: fonts,
    isTestGuest: false,
    rsvpDone: false,
    rsvpStatus: null,
    setRsvpDone: vi.fn(),
    handleRSVP: vi.fn().mockResolvedValue(undefined),
    isRsvpDeadlinePassed: () => false,
    getRsvpDeadlineText: () => "",
    renderScrollButton: () => null,
    ...overrides,
  };
}

describe("<RsvpSection />", () => {
  it("shows the unavailable message when the invitation is unpaid and the guest isn't a test guest", () => {
    render(<RsvpSection {...(baseProps({ inv: makeInvitation({ isPaid: false }) }))} />);
    expect(screen.getByText("Confirmação Indisponível")).toBeInTheDocument();
  });

  it("lets a test guest RSVP even on an unpaid invitation", () => {
    render(<RsvpSection {...(baseProps({ inv: makeInvitation({ isPaid: false }), isTestGuest: true }))} />);
    expect(screen.getByText("Confirmar Presença")).toBeInTheDocument();
  });

  it("shows the deadline-passed message when the deadline has passed and no RSVP was made", () => {
    render(<RsvpSection {...(baseProps({ isRsvpDeadlinePassed: () => true, getRsvpDeadlineText: () => "10 Dez 2026" }))} />);
    expect(screen.getByText("Confirmações Encerradas")).toBeInTheDocument();
    expect(screen.getByText(/10 Dez 2026/)).toBeInTheDocument();
  });

  it("shows the confirmation form with Confirmar/Não poderei ir buttons in the pending state", () => {
    render(<RsvpSection {...(baseProps())} />);
    expect(screen.getByText("Confirmar Presença")).toBeInTheDocument();
    expect(screen.getByText("Não poderei ir")).toBeInTheDocument();
  });

  it("calls handleRSVP with CONFIRMED and shows a loading state while pending", async () => {
    let resolve!: () => void;
    const handleRSVP = vi.fn().mockReturnValue(new Promise<void>((r) => { resolve = r; }));
    render(<RsvpSection {...(baseProps({ handleRSVP }))} />);

    fireEvent.click(screen.getByText("Confirmar Presença"));
    expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED");
    expect(await screen.findByText("A confirmar...")).toBeInTheDocument();
    resolve();
    await waitFor(() => expect(screen.queryByText("A confirmar...")).not.toBeInTheDocument());
  });

  it("calls handleRSVP with DECLINED when 'Não poderei ir' is clicked", () => {
    const handleRSVP = vi.fn().mockResolvedValue(undefined);
    render(<RsvpSection {...(baseProps({ handleRSVP }))} />);
    fireEvent.click(screen.getByText("Não poderei ir"));
    expect(handleRSVP).toHaveBeenCalledWith("DECLINED");
  });

  it("shows the confirmed success state with calendar links when rsvpDone and CONFIRMED", () => {
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", inv: makeInvitation({ eventDate: "2026-12-25T18:00:00.000Z" }) }))} />);
    expect(screen.getByText("Presença Confirmada! 🎉")).toBeInTheDocument();
    expect(screen.getByText("Google / Gmail")).toBeInTheDocument();
    expect(screen.getByText("Alterar Confirmação")).toBeInTheDocument();
  });

  it("shows the declined state without calendar links when rsvpDone and DECLINED", () => {
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "DECLINED" }))} />);
    expect(screen.getByText("Obrigado pelo seu feedback!")).toBeInTheDocument();
    expect(screen.queryByText("Google / Gmail")).not.toBeInTheDocument();
  });

  it("hides the 'Alterar Confirmação' button once the deadline has passed", () => {
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", isRsvpDeadlinePassed: () => true, getRsvpDeadlineText: () => "10 Dez 2026" }))} />);
    expect(screen.queryByText("Alterar Confirmação")).not.toBeInTheDocument();
    expect(screen.getByText(/prazo limite para alterações/)).toBeInTheDocument();
  });

  it("lets the guest change their RSVP by calling setRsvpDone(false)", () => {
    const setRsvpDone = vi.fn();
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", setRsvpDone }))} />);
    fireEvent.click(screen.getByText("Alterar Confirmação"));
    expect(setRsvpDone).toHaveBeenCalledWith(false);
  });

  it("renders the countdown when showCountdown and eventDate are set", () => {
    render(<RsvpSection {...(baseProps({ inv: makeInvitation({ showCountdown: true, eventDate: new Date(Date.now() + 86400000).toISOString() }) }))} />);
    expect(screen.getByText("Dias")).toBeInTheDocument();
  });
});
