import { describe, it, expect, vi, afterEach } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SettingsSection from "./SettingsSection";

function Switchable({ initial = true }: { initial?: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <SettingsSection id="story" icon={null} title="Nossa História" summary="120 palavras" enabled={on} onToggle={setOn}>
      <label>Texto<input /></label>
    </SettingsSection>
  );
}

afterEach(() => window.history.replaceState(null, "", "/"));

describe("<SettingsSection />", () => {
  it("starts closed, showing a one-line summary, and opens on tap", async () => {
    const user = userEvent.setup();
    render(<Switchable />);
    expect(screen.getByText("120 palavras")).toBeInTheDocument();
    expect(screen.queryByLabelText("Texto")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Nossa História/ }));
    expect(screen.getByLabelText("Texto")).toBeInTheDocument();
  });

  it("says when a part is off, and switching it on opens it", async () => {
    const user = userEvent.setup();
    render(<Switchable initial={false} />);
    expect(screen.getByText("Desligado — não aparece no convite.")).toBeInTheDocument();
    await user.click(screen.getByRole("switch", { name: 'Mostrar "Nossa História" no convite' }));
    expect(screen.getByLabelText("Texto")).toBeInTheDocument();
  });

  it("opens when the address points at it (#id)", () => {
    window.history.replaceState(null, "", "/x#story");
    Element.prototype.scrollIntoView = vi.fn();
    render(<Switchable />);
    expect(screen.getByLabelText("Texto")).toBeInTheDocument();
  });

  it("a part that's off opens to fill in when a recommendation leads to it, and its first change turns it on", async () => {
    window.history.replaceState(null, "", "/x#story");
    Element.prototype.scrollIntoView = vi.fn();
    const onToggle = vi.fn();
    render(<SettingsSection id="story" icon={null} title="Nossa História" summary="" enabled={false} onToggle={onToggle} fillWhenAsked><label>Texto<input /></label></SettingsSection>);
    expect(onToggle).not.toHaveBeenCalled();
    await userEvent.setup().type(screen.getByLabelText("Texto"), "a");
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("any other part stays closed while it's off", () => {
    window.history.replaceState(null, "", "/x#story");
    Element.prototype.scrollIntoView = vi.fn();
    render(<Switchable initial={false} />);
    expect(screen.queryByLabelText("Texto")).not.toBeInTheDocument();
  });

  it("can be a card with no switch (always on)", () => {
    render(<SettingsSection id="rsvp" icon={null} title="Confirmar Presença" summary="Até 1 de junho" defaultOpen><p>Prazo</p></SettingsSection>);
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.getByText("Prazo")).toBeInTheDocument();
  });
});
