import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { countedGuestData, whatsAppAllowance, whatsAppRefusal } from "./whatsapp-allowance";

beforeEach(() => resetPrismaMock());
afterEach(() => vi.unstubAllEnvs());

describe("WhatsApp approval", () => {
  it("never applies on a couple's own instance", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    expect(await whatsAppRefusal({ id: "i1", whatsappGuestLimit: null }, { whatsappCountedAt: null })).toBeNull();
    expect(await whatsAppAllowance({ id: "i1", whatsappGuestLimit: null })).toMatchObject({ applies: false, approved: true });
    expect(countedGuestData({ whatsappCountedAt: null })).toEqual({});
  });

  it("on the shared app, needs approval and keeps to the number of guests", async () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    expect(await whatsAppRefusal({ id: "i1", whatsappGuestLimit: null }, { whatsappCountedAt: null })).toMatch(/aprovação/);
    prismaMock.guest.count.mockResolvedValue(2);
    expect(await whatsAppRefusal({ id: "i1", whatsappGuestLimit: 3 }, { whatsappCountedAt: null })).toBeNull();
    prismaMock.guest.count.mockResolvedValue(3);
    expect(await whatsAppRefusal({ id: "i1", whatsappGuestLimit: 3 }, { whatsappCountedAt: null })).toMatch(/limite de 3/);
    expect(await whatsAppRefusal({ id: "i1", whatsappGuestLimit: 3 }, { whatsappCountedAt: new Date() })).toBeNull();
    expect(await whatsAppAllowance({ id: "i1", whatsappGuestLimit: 3 })).toEqual({ applies: true, approved: true, limit: 3, used: 3 });
  });

  it("counts a guest only the first time", () => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    const now = new Date();
    expect(countedGuestData({ whatsappCountedAt: null }, now)).toEqual({ whatsappCountedAt: now });
    expect(countedGuestData({ whatsappCountedAt: now })).toEqual({});
  });
});
