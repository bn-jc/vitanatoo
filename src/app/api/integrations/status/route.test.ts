import { describe, it, expect, vi, beforeEach } from "vitest";

const checkWhatsAppStatusMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/integrations", () => ({ checkWhatsAppStatus: checkWhatsAppStatusMock }));

import { withSession } from "@/test/apiTestUtils";
import { GET } from "./route";

const sessionUser = { id: "u1", phone: "841234567", name: "Ana" };

beforeEach(() => checkWhatsAppStatusMock.mockReset());

describe("GET /api/integrations/status", () => {
  it("returns 401 when not logged in", async () => {
    const res = await withSession(null, () => GET());
    expect(res.status).toBe(401);
    expect(checkWhatsAppStatusMock).not.toHaveBeenCalled();
  });

  it("tells a customer only WhatsApp's state, never what Meta answered", async () => {
    checkWhatsAppStatusMock.mockResolvedValue({ state: "error", detail: "Error validating access token" });
    const res = await withSession({ user: sessionUser }, () => GET());
    expect(await res.json()).toEqual({ whatsapp: { state: "error" } });
  });
});
