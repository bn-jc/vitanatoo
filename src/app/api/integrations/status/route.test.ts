import { describe, it, expect, vi, beforeEach } from "vitest";

const { getIntegrationsStatusMock } = vi.hoisted(() => ({
  getIntegrationsStatusMock: vi.fn(),
}));
vi.mock("@/lib/integrations", () => ({ getIntegrationsStatus: getIntegrationsStatusMock }));

import { withSession } from "@/test/apiTestUtils";
import { GET } from "./route";

const sessionUser = { id: "u1", phone: "841234567", name: "Ana" };

beforeEach(() => {
  getIntegrationsStatusMock.mockReset();
});

describe("GET /api/integrations/status", () => {
  it("returns 401 when not logged in", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(401);
    expect(getIntegrationsStatusMock).not.toHaveBeenCalled();
  });

  it("returns the integrations status for a logged-in owner", async () => {
    const status = {
      whatsapp: { state: "connected" },
      storage: { state: "not_configured" },
      email: { state: "error", detail: "auth failed" },
    };
    getIntegrationsStatusMock.mockResolvedValue(status);

    const res = await withSession({ user: sessionUser }, () => GET());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(status);
  });
});
