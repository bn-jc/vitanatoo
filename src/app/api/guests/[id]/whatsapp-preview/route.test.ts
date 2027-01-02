import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp-header-image", () => ({ renderInviteHeader: vi.fn() }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { renderInviteHeader } from "@/lib/whatsapp-header-image";
import { GET } from "./route";

const renderMock = vi.mocked(renderInviteHeader);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

function guestWithInvitation(guestOverrides = {}, invitationOverrides = {}) {
  return {
    ...makeGuest({ id: "g1", name: "Felix Machango", status: "PENDING", ...guestOverrides }),
    invitation: makeInvitation({ userId: sessionUser.id, slug: "sabado", ...invitationOverrides }),
    table: null,
  } as never;
}

const get = (query = "") =>
  withSession({ user: sessionUser }, () => GET(makeRequest(`http://localhost/api/guests/g1/whatsapp-preview${query}`), makeParams({ id: "g1" })));

beforeEach(() => {
  resetPrismaMock();
  prismaMock.sentMessage.count.mockResolvedValue(0);
  renderMock.mockReset().mockResolvedValue(Buffer.from("banner"));
});

describe("GET /api/guests/[id]/whatsapp-preview", () => {
  it("returns 401 for someone else's guest", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({}, { userId: "someone-else" }));
    expect((await get()).status).toBe(401);
  });

  it("describes the template the guest would get", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await get();
    const { template } = await res.json();
    expect(template).toMatchObject({ name: "vitana_convite_casamento", imageHeader: true });
    expect(template.preview).toContain("Estimado(a) Felix Machango");
  });

  it("switches to the reminder once the guest was reached, by WhatsApp or by hand", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    prismaMock.sentMessage.count.mockResolvedValue(1);
    expect((await (await get()).json()).template.name).toBe("vitana_lembrete_convite");
    // Not only "SENT": older rows hold the previous provider's own status.
    expect(prismaMock.sentMessage.count).toHaveBeenCalledWith({ where: { guestId: "g1", status: { not: "FAILED" } } });
  });

  it("returns null for a guest who declined", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "DECLINED" }));
    expect(await (await get()).json()).toEqual({ template: null });
  });

  it("returns the header image as a PNG", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation());
    const res = await get("?image=1");
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("banner");
  });

  it("has no image for a template without one", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(guestWithInvitation({ status: "CONFIRMED" }));
    expect((await get("?image=1")).status).toBe(404);
    expect(renderMock).not.toHaveBeenCalled();
  });
});
