import { describe, it, expect, afterEach, vi } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("robots.txt / sitemap.xml", () => {
  it("disallow everything and list nothing on a couple's instance", () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("APP_URL", "https://ana-joao.vitana.rsvp");
    expect(robots()).toEqual({ rules: [{ userAgent: "*", disallow: "/" }] });
    expect(sitemap()).toEqual([]);
  });

  it("build every URL from APP_URL on the brand site", () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    vi.stubEnv("APP_URL", "https://vitana.rsvp/");
    expect(robots().sitemap).toBe("https://vitana.rsvp/sitemap.xml");
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain("https://vitana.rsvp");
    expect(urls).toContain("https://vitana.rsvp/demos");
    expect(urls.every((url) => url.startsWith("https://vitana.rsvp"))).toBe(true);
  });
});
