import { describe, it, expect, afterEach, vi } from "vitest";
import { DEFAULT_POSTHOG_HOST, getPostHogAssetsHost, getPostHogConfig } from "./posthog-config";

afterEach(() => {
  vi.unstubAllEnvs();
});

function clearPostHogEnv() {
  for (const name of ["POSTHOG_KEY", "POSTHOG_HOST", "NEXT_PUBLIC_POSTHOG_KEY", "NEXT_PUBLIC_POSTHOG_HOST"]) {
    vi.stubEnv(name, "");
  }
}

describe("getPostHogConfig", () => {
  it("returns no key and the default host when nothing is configured", () => {
    clearPostHogEnv();
    expect(getPostHogConfig()).toEqual({ key: null, host: DEFAULT_POSTHOG_HOST });
  });

  it("reads the runtime POSTHOG_* vars, trimming a trailing slash", () => {
    clearPostHogEnv();
    vi.stubEnv("POSTHOG_KEY", "phc_couple");
    vi.stubEnv("POSTHOG_HOST", "https://eu.i.posthog.com/");
    expect(getPostHogConfig()).toEqual({ key: "phc_couple", host: "https://eu.i.posthog.com" });
  });

  it("still honours the legacy NEXT_PUBLIC_POSTHOG_* names", () => {
    clearPostHogEnv();
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_legacy");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://eu.i.posthog.com");
    expect(getPostHogConfig()).toEqual({ key: "phc_legacy", host: "https://eu.i.posthog.com" });
  });

  it("prefers POSTHOG_* over the legacy names", () => {
    clearPostHogEnv();
    vi.stubEnv("POSTHOG_KEY", "phc_new");
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_legacy");
    expect(getPostHogConfig().key).toBe("phc_new");
  });
});

describe("getPostHogAssetsHost", () => {
  it("maps a PostHog Cloud ingest host to its assets host", () => {
    expect(getPostHogAssetsHost("https://us.i.posthog.com")).toBe("https://us-assets.i.posthog.com");
    expect(getPostHogAssetsHost("https://eu.i.posthog.com")).toBe("https://eu-assets.i.posthog.com");
  });

  it("leaves a self-hosted host unchanged", () => {
    expect(getPostHogAssetsHost("https://posthog.example.com")).toBe("https://posthog.example.com");
  });
});
