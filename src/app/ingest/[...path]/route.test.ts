import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response("ok", { status: 200, headers: { "content-type": "text/plain", "set-cookie": "ph=1" } }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("POSTHOG_KEY", "phc_test");
  vi.stubEnv("POSTHOG_HOST", "https://eu.i.posthog.com");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function ctx(path: string[]) {
  return { params: Promise.resolve({ path }) };
}

describe("/ingest/* PostHog proxy", () => {
  it("forwards to the runtime-configured ingest host, keeping the query string", async () => {
    const res = await POST(
      new NextRequest("http://localhost/ingest/e/?ver=1", { method: "POST", body: "payload", headers: { cookie: "session=secret", "content-type": "text/plain" } }),
      ctx(["e", ""])
    );
    expect(res.status).toBe(200);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("https://eu.i.posthog.com/e/?ver=1");
    expect(init.method).toBe("POST");
    expect(new TextDecoder().decode(init.body)).toBe("payload");
    // The owner's session cookie never leaves our domain.
    expect(init.headers.get("cookie")).toBeNull();
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("sends /ingest/static/* to the matching assets host", async () => {
    await GET(new NextRequest("http://localhost/ingest/static/array.js"), ctx(["static", "array.js"]));
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://eu-assets.i.posthog.com/static/array.js");
  });

  it("returns 502 when PostHog is unreachable", async () => {
    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const res = await GET(new NextRequest("http://localhost/ingest/decide/"), ctx(["decide", ""]));
    expect(res.status).toBe(502);
  });
});
