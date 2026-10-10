import { describe, it, expect, afterEach, vi } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("returns a healthy status with a timestamp", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("healthy");
    expect(new Date(json.timestamp).toString()).not.toBe("Invalid Date");
  });

  it("reports the commit the image was built from, shortened", async () => {
    vi.stubEnv("APP_VERSION", "c994bb04b99330721f82817b897f89f42b02233b");
    expect((await (await GET()).json()).version).toBe("c994bb0");
  });

  it("says dev when not running from an image", async () => {
    vi.stubEnv("APP_VERSION", "");
    expect((await (await GET()).json()).version).toBe("dev");
  });
});
