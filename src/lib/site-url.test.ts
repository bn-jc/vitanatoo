import { describe, it, expect, afterEach, vi } from "vitest";
import { buildVitanaReferralUrl, getSiteUrl, VITANA_URL } from "./site-url";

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

describe("buildVitanaReferralUrl", () => {
  it("tags the brand site with source, medium and the referring couple", () => {
    expect(buildVitanaReferralUrl("invite", "ana-joao.vitana.rsvp")).toBe(
      "https://vitana.rsvp/?utm_source=invite&utm_medium=referral&utm_campaign=ana-joao.vitana.rsvp"
    );
  });

  it("omits the campaign when it isn't known", () => {
    expect(buildVitanaReferralUrl("demo")).toBe("https://vitana.rsvp/?utm_source=demo&utm_medium=referral");
    expect(buildVitanaReferralUrl("invite", null)).toBe("https://vitana.rsvp/?utm_source=invite&utm_medium=referral");
  });
});
