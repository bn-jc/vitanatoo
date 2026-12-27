import { describe, it, expect } from "vitest";
import { authPath, safeNextPath } from "./safe-next-path";

describe("safeNextPath", () => {
  it("follows a path on this site", () => {
    expect(safeNextPath("/dashboard/new/from-demo/demo-mpingo")).toBe("/dashboard/new/from-demo/demo-mpingo");
    expect(safeNextPath("/dashboard?tab=guests#top")).toBe("/dashboard?tab=guests#top");
  });

  it("goes to the dashboard when there's no next", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
  });

  it("never leaves the site", () => {
    for (const raw of [
      "https://evil.com",
      "evil.com",
      "//evil.com",
      "/\\evil.com",
      "/\t/evil.com",
      "/\n/evil.com",
      "javascript:alert(1)",
    ]) {
      expect(safeNextPath(raw), raw).toBe("/dashboard");
    }
  });
});

describe("authPath", () => {
  it("carries next, whole, only when there is one", () => {
    expect(authPath("/login", null)).toBe("/login");
    const url = new URL(authPath("/criar-conta", "/dashboard/new?template=onyx&a=1"), "http://x");
    expect(url.searchParams.get("next")).toBe("/dashboard/new?template=onyx&a=1");
  });
});
