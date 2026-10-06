import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rsvp-card-render", () => ({ renderRsvpCard: vi.fn() }));
vi.mock("@/lib/png-to-pdf", () => ({ pngToPdf: vi.fn() }));

import { withSession, makeParams, uniqueIp } from "@/test/apiTestUtils";
import { resetRateLimits } from "@/lib/rate-limit";
import { makeInvitation, makeGuest } from "@/test/fixtures";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { pngToPdf } from "@/lib/png-to-pdf";
import { GET } from "./route";

const renderMock = vi.mocked(renderRsvpCard);
const pdfMock = vi.mocked(pngToPdf);
const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

const get = (query = "", ip = uniqueIp()) =>
  GET(
    new Request(`http://localhost/api/guests/g1/rsvp-card${query}`, { headers: { "x-forwarded-for": ip } }),
    makeParams({ id: "g1" })
  );

function mockGuest(guestOverrides = {}, invitationOverrides = {}) {
  prismaMock.guest.findUnique.mockResolvedValue({
    ...makeGuest({ id: "g1", name: "Família Silva", slug: "familia-silva-abcdefgh", count: 3, status: "CONFIRMED", ...guestOverrides }),
    invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }),
  } as never);
}

beforeEach(() => {
  resetPrismaMock();
  resetRateLimits();
  renderMock.mockReset().mockResolvedValue(Buffer.from("png-bytes"));
  pdfMock.mockReset().mockReturnValue(Buffer.from("pdf-bytes"));
});

describe("GET /api/guests/[id]/rsvp-card", () => {
  it("404s for an unknown guest", async () => {
    prismaMock.guest.findUnique.mockResolvedValue(null);
    const res = await withSession(null, () => get());
    expect(res.status).toBe(404);
  });

  it("gives a confirmed guest their card as a PNG download", async () => {
    mockGuest();
    const res = await withSession(null, () => get());
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Content-Disposition")).toContain('filename="convite-familia-silva-abcdefgh.png"');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("png-bytes");
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "framed", guestName: "Família Silva", count: 3 });
  });

  it("wraps the card in a PDF on request", async () => {
    mockGuest({}, { rsvpCardStyle: "photo" });
    const res = await withSession(null, () => get("?format=pdf"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain('filename="convite-familia-silva-abcdefgh.pdf"');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("pdf-bytes");
    expect(pdfMock).toHaveBeenCalledWith(Buffer.from("png-bytes"), "Convite — Família Silva");
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "photo" });
  });

  it("shows the card in the browser with inline=1", async () => {
    mockGuest();
    const res = await withSession(null, () => get("?format=png&inline=1"));
    expect(res.headers.get("Content-Disposition")).toMatch(/^inline; filename="convite-familia-silva-abcdefgh.png"/);
  });

  it("isn't available to a guest before they confirm", async () => {
    mockGuest({ status: "PENDING" });
    expect((await withSession(null, () => get())).status).toBe(409);
    mockGuest({ status: "DECLINED" });
    expect((await withSession(null, () => get())).status).toBe(409);
    expect(renderMock).not.toHaveBeenCalled();
  });

  it("lets the owner print any guest's card, whatever their answer", async () => {
    for (const status of ["PENDING", "DECLINED"]) {
      mockGuest({ status });
      expect((await withSession({ user: sessionUser }, () => get("?format=pdf"))).status).toBe(200);
    }
    expect(renderMock).toHaveBeenCalledTimes(2);
  });

  it("isn't offered to guests when the couple turned the card off, but the owner gets the framed one", async () => {
    mockGuest({}, { rsvpCardStyle: "none" });
    expect((await withSession(null, () => get())).status).toBe(404);
    expect(renderMock).not.toHaveBeenCalled();

    const res = await withSession({ user: sessionUser }, () => get());
    expect(res.status).toBe(200);
    expect(renderMock.mock.calls[0][0]).toMatchObject({ style: "framed" });
  });

  it("rate-limits guests by IP, but not the owner", async () => {
    mockGuest();
    const ip = uniqueIp();
    for (let i = 0; i < 10; i++) expect((await withSession(null, () => get("", ip))).status).toBe(200);
    expect((await withSession(null, () => get("", ip))).status).toBe(429);
    expect((await withSession({ user: sessionUser }, () => get("", ip))).status).toBe(200);
  });

  it("returns 500 when rendering fails", async () => {
    mockGuest();
    renderMock.mockRejectedValue(new Error("boom"));
    expect((await withSession(null, () => get())).status).toBe(500);
  });
});
