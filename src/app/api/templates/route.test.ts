import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { TEMPLATES } from "@/lib/templates";
import { GET } from "./route";

beforeEach(() => resetPrismaMock());

describe("GET /api/templates", () => {
  it("returns all templates when no overrides exist", async () => {
    prismaMock.platformConfig.findMany.mockResolvedValue([]);
    const res = await GET();
    const json = await res.json();
    expect(json.templates).toHaveLength(TEMPLATES.length);
  });

  it("excludes a template explicitly deactivated via config", async () => {
    const deactivatedId = TEMPLATES[0].id;
    prismaMock.platformConfig.findMany.mockResolvedValue([
      { key: `template:${deactivatedId}:isActive`, value: "false" },
    ] as never);
    const res = await GET();
    const json = await res.json();
    expect(json.templates.some((t: { id: string }) => t.id === deactivatedId)).toBe(false);
    expect(json.templates).toHaveLength(TEMPLATES.length - 1);
  });

  it("includes premium metadata for a template flagged isPremium", async () => {
    const id = TEMPLATES[0].id;
    prismaMock.platformConfig.findMany.mockResolvedValue([
      { key: `template:${id}:isPremium`, value: "true" },
    ] as never);
    const res = await GET();
    const json = await res.json();
    expect(json.metadata[id]).toEqual({ isActive: true, isPremium: true });
  });

  it("fails open with all templates and empty metadata on a database error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    prismaMock.platformConfig.findMany.mockRejectedValue(new Error("db down"));
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.templates).toHaveLength(TEMPLATES.length);
    expect(json.metadata).toEqual({});
  });
});
