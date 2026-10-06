import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rsvp-card-render", () => ({ renderRsvpCard: vi.fn() }));
vi.mock("@/lib/png-to-pdf", () => ({ pngToPdf: vi.fn() }));

import { withSession, makeParams } from "@/test/apiTestUtils";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { pngToPdf } from "@/lib/png-to-pdf";
import { GET } from "./route";

const renderMock = vi.mocked(renderRsvpCard);
const pdfMock = vi.mocked(pngToPdf);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };
const owner = { user: sessionUser };

const get = (query = "") =>
  GET(new Request(`http://localhost/api/guests/g1/rsvp-card${query}`), makeParams({ id: "g1" }));

function mockGuest(guestOverrides = {}, invitationOverrides = {}) {
  prismaMock.guest.findUnique.mockResolvedValue({
    ...makeGuest({ id: "g1", name: "Família Silva", slug: "familia-silva-abcdefgh", count: 3, status: "CONFIRMED", ...guestOverrides }),
    invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }),
  } as never);
}

beforeEach(() => {
  resetPrismaMock();
  renderMock.mockReset().mockResolvedValue(Buffer.from("png-bytes"));
  pdfMock.mockReset().mockReturnValue(Buffer.from("pdf-bytes"));
});

describe("GET /api/guests/[id]/rsvp-card", () => {
  it("is owner-only: guests get their card on WhatsApp or from the couple", async () => {
    mockGuest();
    expect((await withSession(null, () => get())).status).toBe(401);
    expect(renderMock).not.toHaveBeenCalled();
  });

  it("refuses another owner's guest, and an unknown one", async () => {
    mockGuest({}, { userId: "someone-else" });
    expect((await withSession(owner, () => get())).status).toBe(401);
    prismaMock.guest.findUnique.mockResolvedValue(null);
    expect((await withSession(owner, () => get())).status).toBe(401);
    expect(renderMock).not.toHaveBeenCalled();
  });

  it("gives the owner the guest's card as a PNG download", async () => {
    mockGuest();
    const res = await withSession(owner, () => get());
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Content-Disposition")).toContain('attachment; filename="convite-familia-silva-abcdefgh.png"');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("png-bytes");
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "framed", guestName: "Família Silva", count: 3 });
  });

  it("wraps the card in a PDF on request", async () => {
    mockGuest({}, { rsvpCardStyle: "photo" });
    const res = await withSession(owner, () => get("?format=pdf"));
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain('filename="convite-familia-silva-abcdefgh.pdf"');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("pdf-bytes");
    expect(pdfMock).toHaveBeenCalledWith(Buffer.from("png-bytes"), "Convite — Família Silva");
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "photo" });
  });

  it("shows the card in the browser with inline=1", async () => {
    mockGuest();
    const res = await withSession(owner, () => get("?format=png&inline=1"));
    expect(res.headers.get("Content-Disposition")).toMatch(/^inline; filename="convite-familia-silva-abcdefgh.png"/);
  });

  it("prints any guest's card, whatever their answer", async () => {
    for (const status of ["PENDING", "DECLINED"]) {
      mockGuest({ status });
      expect((await withSession(owner, () => get())).status).toBe(200);
    }
  });

  it("uses the framed card when the couple turned the card off", async () => {
    mockGuest({}, { rsvpCardStyle: "none" });
    expect((await withSession(owner, () => get())).status).toBe(200);
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "framed" });
  });

  it("returns 500 when rendering fails", async () => {
    mockGuest();
    renderMock.mockRejectedValue(new Error("boom"));
    expect((await withSession(owner, () => get())).status).toBe(500);
  });
});
