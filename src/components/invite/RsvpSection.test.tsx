import type React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import RsvpSection from "./RsvpSection";
import type { Guest, Invitation, InviteColors, InviteFonts } from "@/lib/invitations";

type RsvpSectionProps = React.ComponentProps<typeof RsvpSection>;

const colors: InviteColors = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const fonts: InviteFonts = { heading: "Serif", body: "Sans" };

function makeInvitation(overrides: Partial<Invitation> = {}): Invitation {
  return { id: "inv1", brideName: "Ana", groomName: "Bruno", ...overrides } as Invitation;
}

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", invitationId: "inv1", name: "Ana Silva", count: 1, status: "PENDING", ...overrides };
}

function baseProps(overrides: Partial<RsvpSectionProps> = {}): RsvpSectionProps {
  return {
    inv: makeInvitation(),
    c: colors,
    f: fonts,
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

  it("does not show a party size message for a single-person guest", () => {
    render(<RsvpSection {...(baseProps({ guest: makeGuest({ count: 1 }) }))} />);
    expect(screen.queryByText(/válido para/)).not.toBeInTheDocument();
  });

  it("shows the party size for a multi-person guest without children", () => {
    render(<RsvpSection {...(baseProps({ guest: makeGuest({ count: 3 }) }))} />);
    expect(screen.getByText("Este convite é válido para 3 pessoas.")).toBeInTheDocument();
  });

  it("shows the adult/children breakdown when the guest has children", () => {
    render(<RsvpSection {...(baseProps({ guest: makeGuest({ count: 4, childrenCount: 2 }) }))} />);
    expect(screen.getByText("Este convite é válido para 4 pessoas (2 adultos e 2 crianças).")).toBeInTheDocument();
  });

  it("tells a confirming guest to expect the WhatsApp confirmation, only when one is on its way", () => {
    const { rerender } = render(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED" })} />);
    expect(screen.queryByTestId("rsvp-whatsapp-note")).not.toBeInTheDocument();

    rerender(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", whatsappReplyComing: true })} />);
    expect(screen.getByTestId("rsvp-whatsapp-note")).toHaveTextContent("Vai receber uma confirmação no WhatsApp.");

    rerender(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "DECLINED", whatsappReplyComing: true })} />);
    expect(screen.queryByTestId("rsvp-whatsapp-note")).not.toBeInTheDocument();
  });

  describe("companion names (Invitation.askCompanionNames)", () => {
    it("asks for nothing when the setting is off", () => {
      render(<RsvpSection {...baseProps({ guest: makeGuest({ count: 3 }) })} />);
      expect(screen.queryByTestId("rsvp-companions")).not.toBeInTheDocument();
    });

    it("asks for nothing when the guest is invited alone", () => {
      render(<RsvpSection {...baseProps({ inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 1 }) })} />);
      expect(screen.queryByTestId("rsvp-companions")).not.toBeInTheDocument();
    });

    it("takes the names in one field, however many the party has room for, and sends them with a confirmation", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 10 }) })} />);
      expect(screen.getAllByRole("textbox")).toHaveLength(1);
      const field = screen.getByLabelText("Nome do acompanhante");
      fireEvent.change(field, { target: { value: "Carlos" } });
      fireEvent.keyDown(field, { key: "Enter" });
      expect(screen.getByText("1 de 9 nomes · pode separar com vírgulas")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", ["Carlos"]);
    });

    it("adds a name still being typed when the guest leaves the field to confirm", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 2 }) })} />);
      const field = screen.getByLabelText("Nome do acompanhante");
      fireEvent.change(field, { target: { value: "Dora" } });
      fireEvent.blur(field);
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", ["Dora"]);
    });

    it("fills in the names saved before, and doesn't send them with a decline", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 2, companionNames: JSON.stringify(["Carlos"]) }) })} />);
      expect(screen.getByText("Carlos")).toBeInTheDocument();
      // One companion and they're named: no field left to type in.
      expect(screen.queryByLabelText("Nome do acompanhante")).not.toBeInTheDocument();
      fireEvent.click(screen.getByText("Não poderei ir"));
      expect(handleRSVP).toHaveBeenCalledWith("DECLINED");
    });

    it("shows names the couple already wrote, for the guest to confirm as they are", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 4, companionNames: JSON.stringify(["Rui", "Sara"]) }) })} />);
      expect(screen.getByText("Quem vem consigo? Confirme os nomes.")).toBeInTheDocument();
      expect(screen.getByTestId("rsvp-companions-hint")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", ["Rui", "Sara"]);
    });

    it("lets the guest fix one of those names", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 4, companionNames: JSON.stringify(["Rui", "Sara"]) }) })} />);
      fireEvent.click(screen.getByRole("button", { name: "Sara" }));
      const field = screen.getByLabelText("Nome do acompanhante");
      expect(field).toHaveValue("Sara");
      fireEvent.change(field, { target: { value: "Sara Machava" } });
      fireEvent.keyDown(field, { key: "Enter" });
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", ["Rui", "Sara Machava"]);
    });

    it("lets the guest remove them all, and confirms with none", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 4, companionNames: JSON.stringify(["Rui", "Sara"]) }) })} />);
      fireEvent.click(screen.getByText("Retirar todos os nomes"));
      expect(screen.queryByText("Rui")).not.toBeInTheDocument();
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", []);
    });

    it("names them on the confirmed screen", () => {
      render(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 3, companionNames: JSON.stringify(["Carlos", "Dora"]) }) })} />);
      expect(screen.getByTestId("rsvp-companions-done")).toHaveTextContent("Com Carlos, Dora");
    });
  });
});
