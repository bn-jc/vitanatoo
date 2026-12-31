import { existsSync } from "node:fs";
import { describe, it, expect, vi } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import Splash from "./Splash";
import { type Invitation } from "@/lib/invitations";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";

const colors = { primary: "#C9A96E", secondary: "#000000", bg: "#FFFFFF", card: "#F5F5F5", text: "#111111", muted: "#666666" };
const fonts = { heading: "Playfair Display", body: "Inter" };
const envelope: Invitation = { ...DEMO_INVITATIONS.demo, splashStyle: "envelope", splashButton: undefined };

function renderSplash(inv: Invitation, handleOpenInvite = vi.fn(), guestName?: string, guestCount?: number, theme: "light" | "dark" = "light") {
  render(
    <Splash
      isOpened={false}
      isClosing={false}
      envelopeState="closed"
      inv={inv}
      theme={theme}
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

  it("opens from anywhere on the envelope, once per tap", () => {
    const open = renderSplash(envelope);
    fireEvent.click(screen.getByText("Toque no envelope para abrir"));
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("envelope-card-content"));
    expect(open).toHaveBeenCalledTimes(2);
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

describe("<Splash /> photo cover", () => {
  it("shows our own bundled drawing until there's a cover photo, never a stock photo", () => {
    const { container } = render(
      <Splash isOpened={false} isClosing={false} envelopeState="closed" inv={{ ...envelope, splashStyle: "hero", splashImage: "" }} theme="light" c={colors} f={fonts}
        handleOpenInvite={vi.fn()} sanitizeText={(text, fallback = "") => text?.trim() || fallback} formatDate={d => d} />
    );
    expect(container.innerHTML).toContain("/demo-art/luzes.jpg");
    expect(container.innerHTML).not.toContain("unsplash");
    expect(existsSync("public/demo-art/luzes.jpg")).toBe(true);
  });
});

describe("<Splash /> doors", () => {
  it("names the seal that opens them, whose only content is an icon", () => {
    const open = renderSplash({ ...envelope, splashStyle: "gatefold" });
    fireEvent.click(screen.getByRole("button", { name: "Abrir Convite" }));
    expect(open).toHaveBeenCalledOnce();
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

describe("<Splash /> envelope without a guest", () => {
  it("writes the couple's first names on the front instead (the preview, demos)", () => {
    renderSplash({ ...envelope, brideName: "Luísa Simbine", groomName: "Benjamim Chambule", nameOrder: null }, vi.fn(), undefined);
    expect(screen.getByTestId("envelope-couple")).toHaveTextContent(/^Luísa & Benjamim$/);
  });

  it("is addressed to the guest instead when there is one", () => {
    renderSplash(envelope, vi.fn(), "Ana Silva");
    expect(screen.getByTestId("splash-addressee")).toHaveTextContent("Ana Silva");
    // The couple stay in view above it, where the seal can't cover them.
    expect(screen.getAllByTestId("envelope-couple")).toHaveLength(1);
  });
});

describe("<Splash /> envelope's card behind the seal", () => {
  it("stays blank until the seal breaks, on every template, as the seal would cover the names", () => {
    renderSplash({ ...envelope, templateId: "album" }, vi.fn(), "Ana Silva");
    expect(screen.getByTestId("envelope-card-content")).toHaveStyle({ opacity: "0" });
    cleanup();
    renderSplash({ ...envelope, templateId: "onyx" }, vi.fn(), "Ana Silva");
    expect(screen.getByTestId("envelope-card-content")).toHaveStyle({ opacity: "0" });
  });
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

describe("<Splash /> seal", () => {
  const seal: Invitation = { ...DEMO_INVITATIONS.demo, groomName: "Tomás", brideName: "Helena", nameOrder: "groom-first", splashStyle: "seal", splashButton: undefined };

  it("shows the guest on the tag, the couple's initials on the seal, and breaks the seal to open", () => {
    const open = renderSplash(seal, vi.fn(), "Família Mabote", 3);
    expect(screen.getByTestId("seal-cover")).toBeInTheDocument();
    expect(screen.getByTestId("splash-addressee")).toHaveTextContent("Família Mabote");
    expect(screen.getByTestId("wax-seal")).toHaveTextContent("T&H");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Tomás & Helena");
    expect(screen.getByTestId("splash-party-size")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quebrar o Selo" }));
    expect(open).toHaveBeenCalledOnce();
  });

  it("puts the cover's own line on the tag when there's no guest", () => {
    renderSplash({ ...seal, splashIntro: "Convite de Casamento" });
    expect(screen.queryByTestId("splash-addressee")).not.toBeInTheDocument();
    expect(screen.getByText("CONVITE DE CASAMENTO")).toBeInTheDocument();
  });
});

describe("<Splash /> regal (a birthday)", () => {
  const regal = {
    ...DEMO_INVITATIONS.demo, type: "birthday", honoreeName: "Anniyah Ndzalama", honoreePronoun: "ela",
    brideName: "", groomName: "", eventTitle: "Anniyah", splashStyle: "regal", splashButton: undefined,
    splashImage: "https://example.com/anniyah.jpg", splashIntro: undefined,
  } as unknown as Invitation;

  it("puts her photo and name on the cover and opens with the button", () => {
    const open = renderSplash(regal, vi.fn(), "Benjamim Chambule", 2);
    expect(screen.getByTestId("regal-cover")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto de Anniyah Ndzalama" })).toHaveAttribute("src", "https://example.com/anniyah.jpg");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Anniyah");
    // The cover is only her and the button; the title belongs to the opening screen.
    expect(screen.queryByText("Princesa de Deus")).not.toBeInTheDocument();
    expect(screen.queryByText("Convite de Aniversário")).not.toBeInTheDocument();
    expect(screen.getByTestId("splash-addressee")).toHaveTextContent("Benjamim Chambule");
    expect(screen.getByTestId("splash-party-size")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Abrir o convite" }));
    expect(open).toHaveBeenCalledOnce();
  });

  it("never shows a wedding's wording or a blank &, on the seal cover either", () => {
    renderSplash({ ...regal, splashStyle: "seal" } as Invitation);
    expect(screen.getByText("O ANIVERSÁRIO DE")).toBeInTheDocument();
    expect(screen.queryByText(/CASAMENTO/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Anniyah Ndzalama$/);
  });
});

describe("<Splash /> text over the cover photo", () => {
  const hint = (templateId: string, theme: "light" | "dark" = "light") => {
    renderSplash({ ...envelope, templateId, splashImage: "/cover.jpg" }, vi.fn(), undefined, undefined, theme);
    return screen.getByText("Toque no envelope para abrir").style.color;
  };
  it("is white on the older templates in the dark, and dark where the photo is washed pale", () => {
    expect(hint("onyx", "dark")).toBe("white");
    cleanup();
    expect(hint("onyx")).toBe("rgb(17, 17, 17)");
  });
  it("takes the invitation's text colour on a template with a setup", () => {
    expect(hint("album")).toBe("rgb(17, 17, 17)");
  });
});

describe("<Splash /> knot and candle covers", () => {
  const wedding: Invitation = { ...DEMO_INVITATIONS["demo-vitana-casamentos"] };
  const birthday: Invitation = { ...DEMO_INVITATIONS["demo-vitana-aniversarios"] };

  it("ties the thread between the couple's first names, once per tap", () => {
    const open = renderSplash(wedding, vi.fn(), "Ana Silva", 2);
    expect(screen.getByRole("heading", { name: /Celso.*&.*Tânia/ })).toBeInTheDocument();
    expect(screen.getByText("Ana Silva")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dar o nó" }));
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId("knot-cover"));
    expect(open).toHaveBeenCalledTimes(2);
  });

  it("says the age in words beside the candles, and leaves it out when it isn't known", () => {
    renderSplash(birthday);
    expect(screen.getByRole("heading", { name: /Nádia.*30 anos/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Soprar e abrir" })).toBeInTheDocument();
    cleanup();
    renderSplash({ ...birthday, honoreeAge: null });
    expect(screen.queryByText(/anos/)).not.toBeInTheDocument();
    expect(screen.getByTestId("age-candles")).toBeInTheDocument();
  });

  it("keeps each to its own kind of event", () => {
    renderSplash({ ...birthday, splashStyle: "knot" });
    expect(screen.queryByTestId("knot-cover")).not.toBeInTheDocument();
    cleanup();
    renderSplash({ ...wedding, splashStyle: "penalty" });
    expect(screen.queryByTestId("penalty-cover")).not.toBeInTheDocument();
    cleanup();
    renderSplash({ ...wedding, splashStyle: "slash" });
    expect(screen.queryByTestId("slash-cover")).not.toBeInTheDocument();
    cleanup();
    renderSplash({ ...wedding, splashStyle: "candle" });
    expect(screen.queryByTestId("candle-cover")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button").length).toBeGreaterThan(0);
  });
});
