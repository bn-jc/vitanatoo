import { describe, it, expect } from "vitest";
import { normalizeSendStatus } from "./sent-message-status";

describe("normalizeSendStatus", () => {
  it("keeps failures", () => {
    expect(normalizeSendStatus("FAILED")).toBe("FAILED");
  });

  it("treats SENT and any provider status (e.g. Evolution's PENDING) as sent", () => {
    expect(normalizeSendStatus("SENT")).toBe("SENT");
    expect(normalizeSendStatus("PENDING")).toBe("SENT");
    expect(normalizeSendStatus("DELIVERY_ACK")).toBe("SENT");
  });
});
