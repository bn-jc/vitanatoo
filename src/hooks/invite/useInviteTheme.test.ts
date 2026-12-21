import { describe, it, expect, afterEach, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { getTemplate } from "@/lib/templates";
import { useInviteTheme } from "./useInviteTheme";

function deviceDark(dark: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: dark && query.includes("dark"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

const themeOf = (id: string) => renderHook(() => useInviteTheme(getTemplate(id))).result.current[0];

describe("useInviteTheme", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("opens Lilás e Ouro Rosa dark on a dark-mode phone (its own dark palette) and light otherwise", () => {
    deviceDark(true);
    expect(themeOf("lilas-ouro-rosa")).toBe("dark");
    deviceDark(false);
    expect(themeOf("lilas-ouro-rosa")).toBe("light");
  });

  it("keeps every other template's opening theme as before", () => {
    deviceDark(false);
    // Dark templates that open dark keep doing so on a light phone.
    expect(themeOf("noite-lilas")).toBe("dark");
    expect(themeOf("noite-de-festa")).toBe("dark");
    // A template with no theme of its own follows the device.
    expect(themeOf("festa")).toBe("light");
    deviceDark(true);
    expect(themeOf("festa")).toBe("dark");
    expect(themeOf("noite-lilas")).toBe("dark");
  });
});
