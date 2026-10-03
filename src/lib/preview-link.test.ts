import { describe, it, expect } from "vitest";
import { invitePreviewPath, previewGuestSlug } from "./preview-link";

describe("invitePreviewPath", () => {
  it("puts the invitation's code on the preview link", () => {
    expect(previewGuestSlug("yeuejhjs")).toBe("preview-yeuejhjs");
    expect(invitePreviewPath({ slug: "sabado", previewCode: "yeuejhjs" })).toBe("/sabado/preview-yeuejhjs");
  });
});
