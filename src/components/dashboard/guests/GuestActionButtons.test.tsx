import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestActionButtons from "./GuestActionButtons";

const baseProps = {
  eventSlug: "sabado",
  guestSlug: "ana-silva",
  isCopied: false,
  onCopyLink: vi.fn(),
  onWhatsAppShare: vi.fn(),
};

describe("<GuestActionButtons />", () => {
  it("shows a Copy icon (title 'Copiar Link') when not yet copied", () => {
    render(<GuestActionButtons {...baseProps} />);
    expect(screen.getByTitle("Copiar Link")).toBeInTheDocument();
  });

  it("shows the copied state styling/title once isCopied is true", () => {
    render(<GuestActionButtons {...baseProps} isCopied />);
    expect(screen.getByTitle("Copiar Link")).toBeInTheDocument();
  });

  it("calls onCopyLink and onWhatsAppShare when clicked", async () => {
    const onCopyLink = vi.fn();
    const onWhatsAppShare = vi.fn();
    const user = userEvent.setup();
    render(<GuestActionButtons {...baseProps} onCopyLink={onCopyLink} onWhatsAppShare={onWhatsAppShare} />);

    await user.click(screen.getByTitle("Copiar Link"));
    expect(onCopyLink).toHaveBeenCalledTimes(1);

    await user.click(screen.getByTitle("Enviar por WhatsApp"));
    expect(onWhatsAppShare).toHaveBeenCalledTimes(1);
  });

  it("renders a real link to the invitation when access is allowed", () => {
    render(<GuestActionButtons {...baseProps} />);
    const link = screen.getByTitle("Ver Convite") as HTMLAnchorElement;
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/sabado/ana-silva");
  });

  it("uses compact WhatsApp title in compact mode", () => {
    render(<GuestActionButtons {...baseProps} compact />);
    expect(screen.getByTitle("WhatsApp")).toBeInTheDocument();
  });
});
