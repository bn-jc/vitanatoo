import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rsvp-card-render", () => ({ renderRsvpCard: vi.fn() }));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { GET } from "./route";

const renderMock = vi.mocked(renderRsvpCard);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const get = (query = "") => GET(new Request(`http://localhost/api/invitations/inv1/rsvp-card${query}`), makeParams({ id: "inv1" }));

beforeEach(() => {
  resetPrismaMock();
  renderMock.mockReset().mockResolvedValue(Buffer.from("png-bytes"));
});

describe("GET /api/invitations/[id]/rsvp-card", () => {
  it("requires a session", async () => {
    const res = await withSession(null, () => get());
    expect(res.status).toBe(401);
    expect(renderMock).not.toHaveBeenCalled();
  });

  it("refuses someone else's invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }) as never);
    const res = await withSession({ user: sessionUser }, () => get());
    expect(res.status).toBe(401);
    expect(renderMock).not.toHaveBeenCalled();
  });

  it("returns the owner a PNG preview for a sample guest, in the requested style", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => get("?style=photo"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("png-bytes");
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "photo", guestName: "Nome do Convidado e esposa", count: 2 });
  });

  it("previews the theme in the request, else the saved one", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, templateId: "onyx", customColors: null, rsvpCardTheme: "light" }) as never);
    await withSession({ user: sessionUser }, () => get("?theme=dark"));
    expect(renderMock.mock.calls[0][0].colors.bg).toBe("#0A0A0A");
    await withSession({ user: sessionUser }, () => get("?theme=bogus"));
    expect(renderMock.mock.calls[1][0].colors.bg).toBe("#FFFFFF");
  });

  it("defaults to the framed card", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    await withSession({ user: sessionUser }, () => get("?style=whatever"));
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "framed" });
  });

  it("returns 500 when rendering fails", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    renderMock.mockRejectedValue(new Error("boom"));
    const res = await withSession({ user: sessionUser }, () => get());
    expect(res.status).toBe(500);
  });
});
