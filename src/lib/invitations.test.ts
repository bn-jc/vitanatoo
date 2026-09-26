import { describe, it, expect, beforeEach, vi } from "vitest";
import { createInvitation } from "./invitations";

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
