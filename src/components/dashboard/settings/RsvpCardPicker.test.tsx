import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { Invitation } from "@/lib/invitations";
import RsvpCardPicker from "./RsvpCardPicker";

const inv = (overrides: Partial<Invitation> = {}) => ({ id: "inv1", ...overrides }) as Invitation;

describe("<RsvpCardPicker />", () => {
  it("selects the framed card by default", () => {
    render(<RsvpCardPicker inv={inv()} updateInv={vi.fn()} />);
    expect(screen.getByRole("radio", { name: /^Moldura/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: /^Foto inteira/ })).toHaveAttribute("aria-checked", "false");
  });

  it("saves the chosen style", () => {
    const updateInv = vi.fn();
    render(<RsvpCardPicker inv={inv()} updateInv={updateInv} />);
    fireEvent.click(screen.getByRole("radio", { name: /^Foto inteira/ }));
    expect(updateInv).toHaveBeenCalledWith({ rsvpCardStyle: "photo" });
  });

  it("previews the card on demand, for the selected style", () => {
    render(<RsvpCardPicker inv={inv({ rsvpCardStyle: "photo" })} updateInv={vi.fn()} />);
    expect(screen.queryByAltText("Pré-visualização do cartão de confirmação")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ver pré-visualização" }));
    const img = screen.getByAltText("Pré-visualização do cartão de confirmação");
    expect(img.getAttribute("src")).toMatch(/^\/api\/invitations\/inv1\/rsvp-card\?style=photo&v=\d+$/);
    expect(screen.getByRole("status")).toHaveTextContent("A gerar o cartão");
    fireEvent.load(img);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Atualizar pré-visualização" })).toBeInTheDocument();
  });

  it("says so when the preview can't be generated", () => {
    render(<RsvpCardPicker inv={inv()} updateInv={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ver pré-visualização" }));
    fireEvent.error(screen.getByAltText("Pré-visualização do cartão de confirmação"));
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível");
  });

  it("has nothing to preview for text-only", () => {
    render(<RsvpCardPicker inv={inv({ rsvpCardStyle: "none" })} updateInv={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Ver pré-visualização" })).not.toBeInTheDocument();
  });
});
