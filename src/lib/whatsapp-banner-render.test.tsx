import { describe, it, expect, vi, afterEach } from "vitest";
import { makeInvitation } from "@/test/fixtures";
import { toClientInvitation } from "@/lib/db-utils";
import { BANNER_SIZE } from "./whatsapp-banner-render";
import { renderConfirmationHeader, renderInviteHeader } from "./whatsapp-header-image";

/** Width and height from a PNG's IHDR chunk. */
function pngSize(png: Buffer) {
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

const PROGRAM = JSON.stringify([
  { id: "1", time: "9:00", title: "Cerimónia Religiosa", location: "Igreja do Nazareno de Bagamoio" },
  { id: "2", time: "13:30", title: "Cerimónia Civil", location: "Salão de evento Eyzen" },
  { id: "3", time: "15:00", title: "Copo de Água", location: "Salão de evento Eyzen" },
]);

function invitation(overrides: Record<string, unknown> = {}) {
  return toClientInvitation(makeInvitation({ slug: "sabado", eventDate: new Date("2026-11-28T00:00:00Z"), programItems: PROGRAM, splashImage: null, ...overrides } as never));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("WhatsApp template header images", () => {
  it("draws the invitation at 1.91:1, the shape WhatsApp shows uncropped", async () => {
    const png = await renderInviteHeader(invitation(), { name: "Felix Machango", count: 1, slug: "felix" }, { siteUrl: "https://luyben.vitana.rsvp" });
    expect(pngSize(png)).toEqual(BANNER_SIZE);
  }, 30000);

  it("draws the confirmation, even with the card turned off in Settings", async () => {
    const png = await renderConfirmationHeader(invitation({ rsvpCardStyle: "none" }), { name: "Felix Machango", slug: "felix" }, 2, "https://luyben.vitana.rsvp");
    expect(pngSize(png)).toEqual(BANNER_SIZE);
  }, 30000);

  it("still draws when the couple photo can't be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 404 })));
    const png = await renderInviteHeader(invitation({ splashImage: "https://example.com/missing.jpg" }), { name: "Ana", count: 2, slug: "ana" }, { siteUrl: "https://x.vitana.rsvp" });
    expect(pngSize(png)).toEqual(BANNER_SIZE);
  }, 30000);
});
