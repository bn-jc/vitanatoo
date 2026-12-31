import { describe, expect, it, vi } from "vitest";
import type { CaptureResult } from "posthog-js";

vi.mock("posthog-js", () => ({ default: { __loaded: false } }));

import { dropInAppBrowserErrors } from "./posthog-client";

function captured(event: string, properties: Record<string, unknown> = {}): CaptureResult {
  return { uuid: "1", event, properties };
}
const exception = (...values: unknown[]) =>
  captured("$exception", { $exception_list: values.map((value) => ({ type: "ReferenceError", value })) });

describe("dropInAppBrowserErrors", () => {
  it("drops the autofill error of Instagram's browser", () => {
    expect(dropInAppBrowserErrors(exception("Can't find variable: _AutofillCallbackHandler"))).toBeNull();
  });

  it("keeps every other error, also one reported along with it", () => {
    const events = [
      exception("Can't find variable: guest"),
      exception("Can't find variable: _AutofillCallbackHandler", "Failed to save"),
      exception(undefined),
      exception(),
      captured("$exception"),
    ];
    for (const event of events) expect(dropInAppBrowserErrors(event)).toBe(event);
  });

  it("leaves other events alone", () => {
    const event = captured("$pageview");
    expect(dropInAppBrowserErrors(event)).toBe(event);
    expect(dropInAppBrowserErrors(null)).toBeNull();
  });
});
