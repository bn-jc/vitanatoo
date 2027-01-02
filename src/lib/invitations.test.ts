import { describe, it, expect, beforeEach, vi } from "vitest";
import { createInvitation, getMessages } from "./invitations";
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
  it("every old slug redirects to a demo that exists, or to the gallery, and isn't itself a demo", () => {
    for (const [oldSlug, newSlug] of Object.entries(DEMO_SLUG_REDIRECTS)) {
      if (newSlug !== "demos") expect(DEMO_INVITATIONS).toHaveProperty(newSlug);
      expect(DEMO_INVITATIONS).not.toHaveProperty(oldSlug);
    }
  });

  it("canonicalDemoSlug follows a redirect and leaves current slugs alone", () => {
    expect(canonicalDemoSlug("demo-onyx")).toBe("demo-mpingo");
    expect(canonicalDemoSlug("demo-capulana")).toBe("demos");
    expect(canonicalDemoSlug("demo-marfim")).toBe("demo-marfim");
    expect(canonicalDemoSlug("constructor")).toBe("constructor");
  });

  it("each demo's id matches its slug", () => {
    for (const [slug, inv] of Object.entries(DEMO_INVITATIONS)) {
      expect(inv.id).toBe(slug);
    }
  });
});

it("asks for no mural of an invitation still being made (its preview has no real id)", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  expect(await getMessages("preview")).toEqual([]);
  expect(fetchMock).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});
