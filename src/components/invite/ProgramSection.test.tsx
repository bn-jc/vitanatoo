import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ProgramSection from "./ProgramSection";
import type { Invitation } from "@/lib/invitations";

const c = { primary: "#F2CF7A", secondary: "#DDA8FF", bg: "#2E1650", card: "#3D2066", text: "#FFF8EC", muted: "#DCCFEE" };
const f = { heading: "Playfair Display", body: "Outfit" };
const items = [{ id: "1", time: "15:00", title: "Festa", location: "Salão Real", map: "" }];
const make = (o: Partial<Invitation>) => ({ showProgram: true, programItems: items, ...o }) as unknown as Invitation;
const scroll = () => null;

describe("<ProgramSection /> dress code", () => {
  it("shows the dress code under the programme", () => {
    render(<ProgramSection inv={make({ dressCode: "Smart Casual" })} c={c} f={f} renderScrollButton={scroll} />);
    expect(screen.getByText("Festa")).toBeInTheDocument();
    expect(screen.getByText("Dress Code")).toBeInTheDocument();
    expect(screen.getByText("Smart Casual")).toBeInTheDocument();
  });

  it("shows nothing about a dress code when none is set", () => {
    render(<ProgramSection inv={make({ dressCode: "  " })} c={c} f={f} renderScrollButton={scroll} />);
    expect(screen.queryByText("Dress Code")).not.toBeInTheDocument();
  });

  it("shows the dress code on its own with the programme off", () => {
    render(<ProgramSection inv={make({ showProgram: false, dressCode: "Smart Casual" })} c={c} f={f} renderScrollButton={scroll} />);
    expect(screen.queryByText("Festa")).not.toBeInTheDocument();
    expect(screen.getByText("Smart Casual")).toBeInTheDocument();
  });

  it("renders nothing with the programme off and no dress code", () => {
    const { container } = render(<ProgramSection inv={make({ showProgram: false })} c={c} f={f} renderScrollButton={scroll} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("<ProgramSection /> note", () => {
  it("shows the note under the programme", () => {
    render(<ProgramSection inv={make({ programNote: "Vamos ter muitas brincadeiras para pais e crianças." })} c={c} f={f} renderScrollButton={scroll} />);
    expect(screen.getByText("Vamos ter muitas brincadeiras para pais e crianças.")).toBeInTheDocument();
  });

  it("hides the note with the programme off", () => {
    const { container } = render(<ProgramSection inv={make({ showProgram: false, programNote: "Brincadeiras" })} c={c} f={f} renderScrollButton={scroll} />);
    expect(container).toBeEmptyDOMElement();
  });
});
