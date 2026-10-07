import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/invite-image-render", () => ({ renderInviteImage: vi.fn() }));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { renderInviteImage } from "@/lib/invite-image-render";
import { GET } from "./route";

const renderMock = vi.mocked(renderInviteImage);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const get = (query = "") => GET(new Request(`http://localhost/api/invitations/inv1/invite-image${query}`), makeParams({ id: "inv1" }));

beforeEach(() => {
  resetPrismaMock();
  renderMock.mockReset().mockResolvedValue(Buffer.from("png-bytes"));
});

describe("GET /api/invitations/[id]/invite-image", () => {
  it("is owner-only", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: "someone-else" }) as never);
    expect((await withSession({ user: sessionUser }, () => get())).status).toBe(401);
    expect((await withSession(null, () => get())).status).toBe(401);
  });

  it("previews the image for a sample guest with no table", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id }) as never);
    const res = await withSession({ user: sessionUser }, () => get());
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    const data = renderMock.mock.calls[0][0];
    expect(data.style).toBe("card");
    if (data.style === "card") {
      expect(data.card).toMatchObject({ guestName: "Nome do Convidado e esposa" });
      expect(data.invite.details).not.toMatch(/Mesa/);
    }
  });

  it("previews the style asked for, else the saved one", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ userId: sessionUser.id, inviteImageStyle: "seal" }) as never);
    await withSession({ user: sessionUser }, () => get());
    expect(renderMock.mock.calls[0][0].style).toBe("seal");
    await withSession({ user: sessionUser }, () => get("?style=card"));
    expect(renderMock.mock.calls[1][0].style).toBe("card");
  });
});
