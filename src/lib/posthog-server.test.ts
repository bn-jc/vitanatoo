import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const { captureExceptionMock, captureMock, PostHogMock } = vi.hoisted(() => {
  const captureExceptionMock = vi.fn();
  const captureMock = vi.fn();
  const PostHogMock = vi.fn().mockImplementation(() => ({ captureException: captureExceptionMock, capture: captureMock }));
  return { captureExceptionMock, captureMock, PostHogMock };
});
vi.mock("posthog-node", () => ({ PostHog: PostHogMock }));

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  captureExceptionMock.mockReset();
  captureMock.mockReset();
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

describe("runtime config", () => {
  it("uses the runtime POSTHOG_KEY/POSTHOG_HOST (per-instance, not build-time)", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    vi.stubEnv("POSTHOG_KEY", "phc_couple");
    vi.stubEnv("POSTHOG_HOST", "https://eu.i.posthog.com");
    const { captureServerException } = await import("./posthog-server");

    captureServerException(new Error("boom"));

    expect(PostHogMock).toHaveBeenCalledWith("phc_couple", expect.objectContaining({ host: "https://eu.i.posthog.com" }));
  });
});

describe("captureServerEvent", () => {
  it("no-ops when NEXT_PUBLIC_POSTHOG_KEY isn't set", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    const { captureServerEvent } = await import("./posthog-server");

    captureServerEvent("whatsapp_message_sent", { success: true });

    expect(PostHogMock).not.toHaveBeenCalled();
    expect(captureMock).not.toHaveBeenCalled();
  });

  it("forwards the event to PostHog with a default distinctId when configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    const { captureServerEvent } = await import("./posthog-server");

    captureServerEvent("whatsapp_message_sent", { success: false, reason: "http_error" });

    expect(captureMock).toHaveBeenCalledWith({
      distinctId: "vitana-server",
      event: "whatsapp_message_sent",
      properties: { success: false, reason: "http_error" },
    });
  });
});
