import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const { captureExceptionMock, PostHogMock } = vi.hoisted(() => {
  const captureExceptionMock = vi.fn();
  const PostHogMock = vi.fn().mockImplementation(() => ({ captureException: captureExceptionMock }));
  return { captureExceptionMock, PostHogMock };
});
vi.mock("posthog-node", () => ({ PostHog: PostHogMock }));

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  captureExceptionMock.mockReset();
  PostHogMock.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("captureServerException", () => {
  it("no-ops when NEXT_PUBLIC_POSTHOG_KEY isn't set", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    const { captureServerException } = await import("./posthog-server");

    captureServerException(new Error("boom"));

    expect(PostHogMock).not.toHaveBeenCalled();
    expect(captureExceptionMock).not.toHaveBeenCalled();
  });

  it("forwards the exception to PostHog when configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    const { captureServerException } = await import("./posthog-server");

    const error = new Error("boom");
    captureServerException(error, "user1", { route: "/api/upload" });

    expect(PostHogMock).toHaveBeenCalledWith("phc_test", expect.objectContaining({ host: expect.any(String) }));
    expect(captureExceptionMock).toHaveBeenCalledWith(error, "user1", { route: "/api/upload" });
  });
});
