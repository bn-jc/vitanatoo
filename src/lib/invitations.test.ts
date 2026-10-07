import { describe, it, expect, beforeEach, vi } from "vitest";
import { createInvitation } from "./invitations";
import { canonicalDemoSlug, DEMO_INVITATIONS, DEMO_SLUG_REDIRECTS } from "./demo-invitations";

const fetchMock = vi.fn();

function sentPayload() {
  return JSON.parse(fetchMock.mock.calls[0][1].body);
}

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => ({ id: "inv1" }) });
  vi.stubGlobal("fetch", fetchMock);
});

describe("createInvitation", () => {
  it("defaults the title to 'Groom & Bride', matching the onboarding wizard", async () => {
    await createInvitation({ brideName: "Ana", groomName: "Bruno" });
    expect(sentPayload().title).toBe("Bruno & Ana");
  });

  it("falls back to placeholder names when none are given", async () => {
    await createInvitation({});
    expect(sentPayload().title).toBe("Noivo & Noiva");
  });

  it("keeps an explicitly passed title", async () => {
    await createInvitation({ title: "Sábado", brideName: "Ana", groomName: "Bruno" });
    expect(sentPayload().title).toBe("Sábado");
  });
});

describe("demo slugs", () => {
  it("every old slug redirects to a demo that exists, and isn't itself a demo", () => {
    for (const [oldSlug, newSlug] of Object.entries(DEMO_SLUG_REDIRECTS)) {
      expect(DEMO_INVITATIONS).toHaveProperty(newSlug);
      expect(DEMO_INVITATIONS).not.toHaveProperty(oldSlug);
    }
  });

  it("canonicalDemoSlug follows a redirect and leaves current slugs alone", () => {
    expect(canonicalDemoSlug("demo-onyx")).toBe("demo-mpingo");
    expect(canonicalDemoSlug("demo-polana")).toBe("demo");
    expect(canonicalDemoSlug("demo-capulana")).toBe("demo-capulana");
    expect(canonicalDemoSlug("constructor")).toBe("constructor");
  });

  it("each demo's id matches its slug (the flagship keeps its historical id)", () => {
    for (const [slug, inv] of Object.entries(DEMO_INVITATIONS)) {
      if (slug !== "demo") expect(inv.id).toBe(slug);
    }
  });
});
