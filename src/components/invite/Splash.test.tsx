import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Splash from "./Splash";
import { DEMO_INVITATIONS, type Invitation } from "@/lib/invitations";

const colors = { primary: "#C9A96E", secondary: "#000000", bg: "#FFFFFF", card: "#F5F5F5", text: "#111111", muted: "#666666" };
const fonts = { heading: "Playfair Display", body: "Inter" };
const envelope: Invitation = { ...DEMO_INVITATIONS.demo, splashStyle: "envelope", splashButton: undefined };

function renderSplash(inv: Invitation, handleOpenInvite = vi.fn(), guestName?: string, guestCount?: number) {
  render(
    <Splash
      isOpened={false}
      isClosing={false}
      envelopeState="closed"
      inv={inv}
      theme="light"
      c={colors}
      f={fonts}
      handleOpenInvite={handleOpenInvite}
      sanitizeText={(text, fallback = "") => text?.trim() || fallback}
      formatDate={d => d}
      guestName={guestName}
      guestCount={guestCount}
    />
  );
  return handleOpenInvite;
}

describe("<Splash /> envelope", () => {
  it("names the wax seal, whose only content is an icon, for screen readers", () => {
    const open = renderSplash(envelope);
    fireEvent.click(screen.getByRole("button", { name: "Abrir convite" }));
    expect(open).toHaveBeenCalledOnce();
  });

  it("uses the couple's own hint text as the seal's name when they set one", () => {
    renderSplash({ ...envelope, splashButton: "Toque no lacre" });
    expect(screen.getByRole("button", { name: "Toque no lacre" })).toBeInTheDocument();
  });

  it("keeps a keyboard focus ring (no inline outline: none)", () => {
    renderSplash(envelope);
    const seal = screen.getByRole("button", { name: "Abrir convite" });
    expect(seal).toHaveClass("splash-open-btn");
    expect(seal.style.outline).toBe("");
  });
});

describe("<Splash /> addressee", () => {
  for (const splashStyle of ["envelope", "clean", "hero", "gatefold"] as const) {
    it(`addresses the ${splashStyle} splash to the guest`, () => {
      renderSplash({ ...envelope, splashStyle }, vi.fn(), "  Ana e João Silva ");
      expect(screen.getByTestId("splash-addressee")).toHaveTextContent(/^Para Ana e João Silva$/);
    });

    it(`leaves the ${splashStyle} splash unaddressed without a guest (preview, demos)`, () => {
      renderSplash({ ...envelope, splashStyle }, vi.fn(), "   ");
      expect(screen.queryByTestId("splash-addressee")).not.toBeInTheDocument();
    });
  }
});

describe("<Splash /> party size", () => {
  for (const splashStyle of ["envelope", "clean", "hero", "gatefold"] as const) {
    it(`shows the ${splashStyle} splash's party size for 2 or more`, () => {
      renderSplash({ ...envelope, splashStyle }, vi.fn(), "Ana e João Silva", 3);
      expect(screen.getByTestId("splash-party-size")).toHaveTextContent("Válido para 3 pessoas");
    });

    it(`hides the ${splashStyle} splash's party size for a guest invited alone`, () => {
      renderSplash({ ...envelope, splashStyle }, vi.fn(), "Ana Silva", 1);
      expect(screen.queryByTestId("splash-party-size")).not.toBeInTheDocument();
    });
  }

  it("shows no party size without a guest name (preview, demos)", () => {
    renderSplash(envelope, vi.fn(), undefined, 3);
    expect(screen.queryByTestId("splash-party-size")).not.toBeInTheDocument();
  });
});
