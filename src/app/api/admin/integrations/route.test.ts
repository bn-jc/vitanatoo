import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeRequest, withSession } from "@/test/apiTestUtils";

const getIntegrationsStatus = vi.hoisted(() => vi.fn());
vi.mock("@/lib/integrations", () => ({ getIntegrationsStatus }));
import { GET } from "./route";

const admin = { user: { id: "a1", phone: "849999999", name: "Admin" } };
const customer = { user: { id: "u1", phone: "841234567", name: "Ana" } };
const status = { whatsapp: { state: "connected" }, storage: { state: "not_configured" }, email: { state: "error", detail: "auth failed" } };
const get = (session: typeof admin | null) => withSession(session, () => GET(makeRequest("http://x/api/admin/integrations")));

beforeEach(() => {
  getIntegrationsStatus.mockReset().mockResolvedValue(status);
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_PHONES", "849999999");
});
afterEach(() => vi.unstubAllEnvs());

describe("GET /api/admin/integrations", () => {
  it("is only for our admins", async () => {
    expect((await get(null)).status).toBe(401);
    expect((await get(customer)).status).toBe(401);
    expect(getIntegrationsStatus).not.toHaveBeenCalled();
  });

  it("gives an admin every service, with what went wrong", async () => {
    const res = await get(admin);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(status);
  });
});
