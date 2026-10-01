import { describe, it, expect, afterEach, vi } from "vitest";
import robots from "./robots";
import sitemap from "./sitemap";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("robots.txt / sitemap.xml", () => {
  it("disallow crawlers and list nothing on a couple's instance, but let user-triggered assistants read invitations", () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    vi.stubEnv("APP_URL", "https://ana-joao.vitana.rsvp");
    expect(robots()).toEqual({
      rules: [
        { userAgent: "*", disallow: "/" },
        {
          userAgent: ["Claude-User", "ChatGPT-User", "Perplexity-User"],
          allow: "/",
          disallow: ["/dashboard", "/api", "/onboarding", "/login"],
        },
      ],
    });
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

describe("page metadata", () => {
  it("the root layout sets no site-wide canonical, and the default title names Moçambique", async () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    vi.stubEnv("APP_URL", "https://vitana.rsvp");
    const { generateMetadata } = await import("./layout");
    const meta = await generateMetadata();
    expect(meta.alternates).toBeUndefined();
    expect(String((meta.title as { default: string }).default)).toContain("Moçambique");
  });

  it("each indexable brand-site page is its own canonical", async () => {
    vi.stubEnv("INSTANCE_MODE", "marketing");
    const home = await (await import("./page")).generateMetadata();
    const demos = (await import("./demos/page")).metadata;
    const templates = (await import("./templates/layout")).metadata;
    const terms = (await import("./terms/page")).metadata;
    expect(home.alternates?.canonical).toBe("/");
    expect(demos.alternates?.canonical).toBe("/demos");
    expect(templates.alternates?.canonical).toBe("/templates");
    expect(terms.alternates?.canonical).toBe("/terms");
  });
});
