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
    expect(screen.getByText("Google")).toBeInTheDocument();
    expect(screen.getByText("Alterar resposta")).toBeInTheDocument();
  });

  it("shows the declined state without calendar links when rsvpDone and DECLINED", () => {
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "DECLINED" }))} />);
    expect(screen.getByText("Obrigado por nos responder")).toBeInTheDocument();
    expect(screen.queryByText("Google")).not.toBeInTheDocument();
  });

  it("hides the 'Alterar resposta' button once the deadline has passed", () => {
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", isRsvpDeadlinePassed: () => true, getRsvpDeadlineText: () => "10 Dez 2026" }))} />);
    expect(screen.queryByText("Alterar resposta")).not.toBeInTheDocument();
    expect(screen.getByText(/prazo limite para alterações/)).toBeInTheDocument();
  });

  it("says why an answer wasn't saved right above the button, out loud", () => {
    render(<RsvpSection {...baseProps({ rsvpError: "Não conseguimos guardar a sua resposta." })} />);
    const error = screen.getByRole("alert");
    expect(error).toHaveTextContent("Não conseguimos guardar a sua resposta.");
    expect(error.nextElementSibling).toBe(screen.getByRole("button", { name: "Confirmar Presença" }));
  });

  it("brings the card back into view and focus once the answer is saved, not on arriving with one", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const arrived = render(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED" })} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    arrived.unmount();

    const { rerender } = render(<RsvpSection {...baseProps()} />);
    fireEvent.click(screen.getByText("Confirmar Presença"));
    rerender(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED" })} />);
    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(document.getElementById("rsvp-card")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Presença confirmada.");
    Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  });

  it("asks first and explains after: the note on children comes under the buttons", () => {
    render(<RsvpSection {...baseProps({ guest: makeGuest({ count: 3 }) })} />);
    const note = screen.getByText(/não é extensível a crianças/);
    expect(screen.getByText("Não poderei ir").compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("tells who confirmed where to be first, and when, before the calendars", () => {
    const programItems = [{ id: "p1", title: "Cerimónia Religiosa", time: "10:00", location: "Igreja da Polana", map: "" }];
    render(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", inv: makeInvitation({ eventDate: "2026-12-25T12:00:00.000Z", showProgram: true, programItems } as Partial<Invitation>) })} />);
    const first = screen.getByTestId("rsvp-first-moment");
    expect(first).toHaveTextContent("Sexta-feira, 25 de dezembro de 2026");
    expect(first).toHaveTextContent("10:00 · Cerimónia Religiosa");
    expect(first.querySelector("a")).toHaveAttribute("href", expect.stringContaining("Igreja%20da%20Polana"));
    expect(first.compareDocumentPosition(screen.getByText("Google")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sends a guest who missed the date to whoever invited them", () => {
    render(<RsvpSection {...baseProps({ isRsvpDeadlinePassed: () => true, getRsvpDeadlineText: () => "10 Dez 2026" })} />);
    expect(screen.getByText(/fale diretamente com os noivos/)).toBeInTheDocument();
  });

  it("lets the guest change their RSVP by calling setRsvpDone(false)", () => {
    const setRsvpDone = vi.fn();
    render(<RsvpSection {...(baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", setRsvpDone }))} />);
    fireEvent.click(screen.getByText("Alterar resposta"));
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

  it("keeps the note that the invite isn't extensible to children", () => {
    render(<RsvpSection {...(baseProps({ guest: makeGuest({ count: 4 }) }))} />);
    expect(screen.getByText(/Este convite não é extensível a crianças fora do número de pessoas indicado/)).toBeInTheDocument();
  });

  it("hides the children note when the couple turned it off", () => {
    render(<RsvpSection {...(baseProps({ inv: makeInvitation({ showChildrenNote: false }), guest: makeGuest({ count: 4 }) }))} />);
    expect(screen.queryByText(/não é extensível a crianças/)).not.toBeInTheDocument();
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
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { companionNames: ["Carlos"] });
    });

    it("adds a name still being typed when the guest leaves the field to confirm", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 2 }) })} />);
      const field = screen.getByLabelText("Nome do acompanhante");
      fireEvent.change(field, { target: { value: "Dora" } });
      fireEvent.blur(field);
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { companionNames: ["Dora"] });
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
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { companionNames: ["Rui", "Sara"] });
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
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { companionNames: ["Rui", "Sara Machava"] });
    });

    it("lets the guest remove them all, and confirms with none", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 4, companionNames: JSON.stringify(["Rui", "Sara"]) }) })} />);
      fireEvent.click(screen.getByText("Retirar todos os nomes"));
      expect(screen.queryByText("Rui")).not.toBeInTheDocument();
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { companionNames: [] });
    });

    it("lets fewer people come only after the guest removes the extra names", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askCompanionNames: true, askAttendingCount: true }), guest: makeGuest({ count: 3, companionNames: JSON.stringify(["Rui", "Sara"]) }) })} />);
      fireEvent.click(screen.getByRole("button", { name: "Menos uma pessoa" }));
      expect(screen.getByTestId("rsvp-companions-extra")).toHaveTextContent("Vêm 2 pessoas: retire 1 nome.");
      expect(screen.getByText("Confirmar Presença").closest("button")).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Remover Sara" }));
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { attendingCount: 2, companionNames: ["Rui"] });
    });

    it("names them on the confirmed screen", () => {
      render(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", inv: makeInvitation({ askCompanionNames: true }), guest: makeGuest({ count: 3, companionNames: JSON.stringify(["Carlos", "Dora"]) }) })} />);
      expect(screen.getByTestId("rsvp-companions-done")).toHaveTextContent("Com Carlos, Dora");
    });
  });

  describe("how many are coming (Invitation.askAttendingCount)", () => {
    it("asks nothing when the setting is off, or the guest is invited alone", () => {
      const { rerender } = render(<RsvpSection {...baseProps({ guest: makeGuest({ count: 4 }) })} />);
      expect(screen.queryByTestId("rsvp-attending")).not.toBeInTheDocument();
      rerender(<RsvpSection {...baseProps({ inv: makeInvitation({ askAttendingCount: true }), guest: makeGuest({ count: 1 }) })} />);
      expect(screen.queryByTestId("rsvp-attending")).not.toBeInTheDocument();
    });

    it("starts at everyone, goes from 1 to the invite and sends the number", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askAttendingCount: true }), guest: makeGuest({ count: 3 }) })} />);
      expect(screen.getByTestId("rsvp-attending-count")).toHaveTextContent("3 de 3");
      expect(screen.getByRole("button", { name: "Mais uma pessoa" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Menos uma pessoa" }));
      fireEvent.click(screen.getByRole("button", { name: "Menos uma pessoa" }));
      expect(screen.getByTestId("rsvp-attending-count")).toHaveTextContent("1 de 3");
      expect(screen.getByRole("button", { name: "Menos uma pessoa" })).toBeDisabled();
      fireEvent.click(screen.getByText("Confirmar Presença"));
      expect(handleRSVP).toHaveBeenCalledWith("CONFIRMED", { attendingCount: 1 });
    });

    it("starts from the guest's earlier answer, and a decline sends no number", () => {
      const handleRSVP = vi.fn().mockResolvedValue(undefined);
      render(<RsvpSection {...baseProps({ handleRSVP, inv: makeInvitation({ askAttendingCount: true }), guest: makeGuest({ count: 4, attendingCount: 2 }) })} />);
      expect(screen.getByTestId("rsvp-attending-count")).toHaveTextContent("2 de 4");
      fireEvent.click(screen.getByText("Não poderei ir"));
      expect(handleRSVP).toHaveBeenCalledWith("DECLINED");
    });

    it("says how many on the confirmed screen when fewer are coming", () => {
      render(<RsvpSection {...baseProps({ rsvpDone: true, rsvpStatus: "CONFIRMED", inv: makeInvitation({ askAttendingCount: true }), guest: makeGuest({ count: 4, attendingCount: 3 }) })} />);
      expect(screen.getByTestId("rsvp-attending-done")).toHaveTextContent("Para 3 pessoas (de 4).");
    });
  });
});
