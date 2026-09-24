import { describe, it, expect, afterEach, vi } from "vitest";
import { getSiteUrl, VITANA_URL } from "./site-url";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getSiteUrl", () => {
  it("returns APP_URL without trailing slashes", () => {
    vi.stubEnv("APP_URL", "https://ana-joao.vitana.rsvp//");
    expect(getSiteUrl()).toBe("https://ana-joao.vitana.rsvp");
  });

  it("falls back to localhost when APP_URL is unset or blank", () => {
    vi.stubEnv("APP_URL", "  ");
    expect(getSiteUrl()).toBe("http://localhost:3000");
  });
});

describe("VITANA_URL", () => {
  it("is the brand site, independent of APP_URL", () => {
    vi.stubEnv("APP_URL", "https://ana-joao.vitana.rsvp");
    expect(VITANA_URL).toBe("https://vitana.rsvp");
  });
});
