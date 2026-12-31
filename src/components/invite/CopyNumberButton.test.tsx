import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import CopyNumberButton from "./CopyNumberButton";

const c = { primary: "#000", secondary: "#111", bg: "#fff", card: "#fff", text: "#000", muted: "#999" };
const show = () => render(<><p id="n1">841234567</p><CopyNumberButton number="841234567" numberId="n1" c={c} /></>);
const button = () => screen.getByRole("button", { name: /841234567/ });

afterEach(() => { vi.unstubAllGlobals(); Reflect.deleteProperty(document, "execCommand"); });

describe("<CopyNumberButton />", () => {
  it("says it copied only once it has", async () => {
    let done!: () => void;
    vi.stubGlobal("navigator", { clipboard: { writeText: () => new Promise<void>((r) => { done = r; }) } });
    show();
    fireEvent.click(button());
    expect(button()).toHaveTextContent("Copiar número");
    done();
    expect(await screen.findByText("Copiado")).toBeInTheDocument();
  });

  it("never says so when the browser refuses: marks the number and says what to do", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("no")) } });
    show();
    fireEvent.click(button());
    expect(await screen.findByText(/Não deu para copiar/)).toBeInTheDocument();
    expect(screen.queryByText("Copiado")).not.toBeInTheDocument();
    expect(window.getSelection()?.toString()).toBe("841234567");
  });

  it("uses the older way where there's no clipboard at all (WhatsApp's own browser)", async () => {
    vi.stubGlobal("navigator", {});
    document.execCommand = vi.fn().mockReturnValue(true);
    show();
    fireEvent.click(button());
    expect(await screen.findByText("Copiado")).toBeInTheDocument();
  });
});
