import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import BroadcastPhonePreview from "./BroadcastPhonePreview";

describe("<BroadcastPhonePreview />", () => {
  it("shows the guest's name and initials avatar", () => {
    render(<BroadcastPhonePreview guestName="Ana Costa" message="Olá!" />);
    expect(screen.getAllByText("Ana Costa")).toHaveLength(1);
    expect(screen.getByText("AC")).toBeInTheDocument();
  });

  it("renders the message content, including *bold* formatting", () => {
    render(<BroadcastPhonePreview guestName="Ana" message="Olá *Ana*, tudo bem?" />);
    expect(screen.getByText("Ana", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByText(/tudo bem\?/)).toBeInTheDocument();
  });

  it("renders a HH:MM timestamp", () => {
    render(<BroadcastPhonePreview guestName="Ana" message="hi" />);
    const timeEls = screen.getAllByText(/^\d{1,2}:\d{2}$/);
    expect(timeEls.length).toBeGreaterThan(0);
  });
});
