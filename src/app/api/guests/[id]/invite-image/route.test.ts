import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/invite-image-render", () => ({ renderInviteImage: vi.fn() }));
vi.mock("@/lib/png-to-pdf", () => ({ pngToPdf: vi.fn() }));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { renderInviteImage } from "@/lib/invite-image-render";
import { pngToPdf } from "@/lib/png-to-pdf";
import type { InviteImageData } from "@/lib/invite-image";
import { GET } from "./route";

const renderMock = vi.mocked(renderInviteImage);
const drawn = () => renderMock.mock.calls[0][0] as Extract<InviteImageData, { style: "card" }>;
const drawnSeal = () => renderMock.mock.calls[0][0] as Extract<InviteImageData, { style: "seal" }>;
const pdfMock = vi.mocked(pngToPdf);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const owner = { user: sessionUser };

const get = (query = "") =>
  GET(new Request(`http://localhost/api/guests/g1/invite-image${query}`), makeParams({ id: "g1" }));

function mockGuest({ table = null, ...guestOverrides }: { table?: object | null; [key: string]: unknown } = {}, invitationOverrides = {}) {
  prismaMock.guest.findUnique.mockResolvedValue({
    ...makeGuest({ id: "g1", name: "Família Silva", slug: "familia-silva-abcdefgh", count: 3, ...guestOverrides }),
    table,
    invitation: makeInvitation({ userId: sessionUser.id, slug: "sabado", ...invitationOverrides }),
  } as never);
}

beforeEach(() => {
  resetPrismaMock();
  renderMock.mockReset().mockResolvedValue(Buffer.from("png-bytes"));
  pdfMock.mockReset().mockReturnValue(Buffer.from("pdf-bytes"));
});

describe("GET /api/guests/[id]/invite-image", () => {
  it("is owner-only", async () => {
    mockGuest();
    expect((await withSession(null, () => get())).status).toBe(401);
    mockGuest({}, { userId: "someone-else" });
    expect((await withSession(owner, () => get())).status).toBe(401);
    expect(renderMock).not.toHaveBeenCalled();
  });

  it("gives the owner the guest's image invite as a PNG, addressed to them", async () => {
    mockGuest();
    const res = await withSession(owner, () => get());
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Content-Disposition")).toContain('attachment; filename="convite-familia-silva-abcdefgh.png"');
    expect(drawn().style).toBe("card");
    expect(drawn().card).toMatchObject({ guestName: "Família Silva", count: 3 });
    expect(drawn().invite.link).toMatch(/\/sabado\/familia-silva-abcdefgh$/);
  });

  it("wraps it in a PDF, or shows it inline, on request", async () => {
    mockGuest();
    const pdf = await withSession(owner, () => get("?format=pdf"));
    expect(pdf.headers.get("Content-Type")).toBe("application/pdf");
    expect(pdfMock).toHaveBeenCalledWith(Buffer.from("png-bytes"), "Convite — Família Silva");
    const inline = await withSession(owner, () => get("?inline=1"));
    expect(inline.headers.get("Content-Disposition")).toMatch(/^inline;/);
  });

  it("puts the guest's table on it once it's revealed", async () => {
    mockGuest({ table: { id: "t1", name: "Alegria", capacity: 8, invitationId: "inv1" } }, { showSeating: true, seatingRevealDate: null });
    prismaMock.guest.findMany.mockResolvedValue([{ status: "CONFIRMED", count: 6, attendingCount: null }] as never);
    await withSession(owner, () => get());
    expect(drawn().invite.details).toMatch(/^Mesa Alegria/);
  });

  it("draws the seal style when the couple chose it, with who sits at the table counted", async () => {
    mockGuest({ table: { id: "t1", name: "Alegria", capacity: 8, invitationId: "inv1" } }, { inviteImageStyle: "seal", showSeating: true, showSeatMap: true, seatingRevealDate: null });
    prismaMock.guest.findMany.mockResolvedValue([{ status: "CONFIRMED", count: 6, attendingCount: null }] as never);
    await withSession(owner, () => get());
    expect(drawnSeal().style).toBe("seal");
    expect(drawnSeal().seal.table).toEqual({ name: "Alegria", seats: { capacity: 8, seated: 6, mine: 3 } });
  });

  it("returns 500 when drawing fails", async () => {
    mockGuest();
    renderMock.mockRejectedValue(new Error("boom"));
    expect((await withSession(owner, () => get())).status).toBe(500);
  });
});
