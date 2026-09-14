import { describe, it, expect } from "vitest";
import { TEMPLATES } from "@/lib/templates";
import { GET } from "./route";

describe("GET /api/templates", () => {
  it("returns all templates with empty metadata", async () => {
    const res = await GET();
    const json = await res.json();
    expect(json.templates).toHaveLength(TEMPLATES.length);
    expect(json.metadata).toEqual({});
  });
});
