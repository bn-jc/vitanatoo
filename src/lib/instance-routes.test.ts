import { describe, it, expect } from "vitest";
import { isCoupleBlockedPath, isMarketingPath } from "./instance-routes";

describe("isMarketingPath", () => {
  it.each([
    "/", "/demos", "/demos/", "/templates", "/terms", "/robots.txt", "/sitemap.xml",
    "/opengraph-image", "/api/health", "/_next/static/chunks/app.js", "/ingest/e/",
    "/demo", "/demo-mpingo", "/demo-capulana",
    // old, pre-rename slugs must get through to their redirect
    "/demo-onyx", "/demo-polana",
    "/og/demo", "/og/demo-mpingo",
  ])("allows %s", (path) => {
    expect(isMarketingPath(path)).toBe(true);
  });

  it.each([
    "/login", "/dashboard", "/dashboard/abc", "/onboarding",
    "/api/auth/login", "/api/guests/1", "/api/upload", "/api/cron/countdown",
    "/sabado", "/sabado/ana-silva", "/sabado/preview", "/demo/ana-silva",
    "/constructor", "/__proto__",
    "/og/sabado", "/og/demo-nope", "/og/demo/extra",
  ])("blocks %s", (path) => {
    expect(isMarketingPath(path)).toBe(false);
  });
});

describe("isCoupleBlockedPath", () => {
  it("blocks the brand site's terms page", () => {
    expect(isCoupleBlockedPath("/terms")).toBe(true);
    expect(isCoupleBlockedPath("/terms/")).toBe(true);
  });

  it("leaves the couple's own pages alone", () => {
    for (const path of ["/", "/login", "/dashboard", "/demos", "/templates", "/sabado/ana-silva"]) {
      expect(isCoupleBlockedPath(path)).toBe(false);
    }
  });
});
