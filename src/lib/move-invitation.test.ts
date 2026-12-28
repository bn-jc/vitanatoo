import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mockClient } from "aws-sdk-client-mock";
import { CopyObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { makeInvitation } from "@/test/fixtures";
import { s3 } from "./storage";
import { moveInvitation } from "./move-invitation";
import { POST } from "@/app/api/admin/invitations/[id]/move/route";

const s3Mock = mockClient(s3);
const CDN = "https://cdn.example.com";
const invitation = {
  ...makeInvitation({ id: "i1", userId: "old", type: "birthday", slug: "anos", ownerHandle: "simango", shareGuestbook: true }),
  splashImage: `${CDN}/users/old/capa.jpg`,
  musicUrl: `${CDN}/users/old/musica.mp3`,
  storyImage: `${CDN}/users/alguem/foto.jpg`,
  galleryImages: JSON.stringify([{ url: `${CDN}/users/old/g1.png`, caption: "Olá" }, "https://images.example.org/x.jpg"]),
};
let plan: object | null;
let customer: object | null;

const moveData = () => prismaMock.invitation.updateMany.mock.calls[0][0].data as Record<string, unknown>;
const deleted = () => s3Mock.commandCalls(DeleteObjectCommand).map((c) => c.args[0].input.Key).sort();

beforeEach(() => {
  resetPrismaMock();
  s3Mock.reset();
  s3Mock.on(CopyObjectCommand).resolves({});
  s3Mock.on(DeleteObjectCommand).resolves({});
  vi.stubEnv("S3_PUBLIC_URL", CDN);
  vi.stubEnv("S3_KEY_PREFIX", "");
  vi.stubEnv("INSTANCE_MODE", "platform");
  vi.stubEnv("ADMIN_SECRET", "s3cret");
  vi.spyOn(console, "error").mockImplementation(() => {});
  plan = null;
  customer = { id: "new", handle: "ndzalama" };
  prismaMock.invitation.findUnique.mockResolvedValue({ ...invitation, user: { handle: "simango" } } as never);
  prismaMock.invitation.findMany.mockResolvedValue([]);
  prismaMock.invitation.count.mockResolvedValue(0);
  prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count: 10 } } as never);
  prismaMock.invitation.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.user.findUnique.mockImplementation((async ({ select }: { select: { plan?: boolean } }) => (select.plan ? { plan } : customer)) as never);
  prismaMock.$transaction.mockImplementation((async (fn: (tx: typeof prismaMock) => unknown) => fn(prismaMock)) as never);
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("moveInvitation", () => {
  it("changes the owner, their address and the photo links, and remembers the old address", async () => {
    expect(await moveInvitation("i1", "new")).toEqual({ ok: true, from: "old" });
    expect(moveData()).toEqual({
      userId: "new",
      ownerHandle: "ndzalama",
      shareGuestbook: false,
      planId: null,
      planGrantedAt: null,
      extraGuests: 0,
      extraDateOfId: null,
      splashImage: `${CDN}/users/new/capa.jpg`,
      musicUrl: `${CDN}/users/new/musica.mp3`,
      galleryImages: JSON.stringify([{ url: `${CDN}/users/new/g1.png`, caption: "Olá" }, "https://images.example.org/x.jpg"]),
    });
    expect(prismaMock.invitationFormerHandle.upsert).toHaveBeenCalledWith(expect.objectContaining({ create: { invitationId: "i1", handle: "simango" } }));
    expect(prismaMock.invitationFormerHandle.deleteMany).toHaveBeenCalledWith({ where: { invitationId: "i1", handle: "ndzalama" } });
    expect(deleted()).toEqual(["capa.jpg", "capa.w800.webp", "g1.png", "g1.w800.webp", "musica.mp3"].map((n) => `users/old/${n}`));
  });

  it("keeps the old files the owner's other invitations still use", async () => {
    prismaMock.invitation.findMany.mockResolvedValue([{ ...invitation, id: "i2", musicUrl: null, galleryImages: null }] as never);
    await moveInvitation("i1", "new");
    expect(deleted()).toEqual(["users/old/g1.png", "users/old/g1.w800.webp", "users/old/musica.mp3"]);
  });

  it("changes nothing when a photo can't be copied", async () => {
    s3Mock.on(CopyObjectCommand, { Key: "users/new/capa.jpg" }).rejects(new Error("down"));
    expect(await moveInvitation("i1", "new")).toMatchObject({ ok: false, status: 502 });
    expect(prismaMock.invitation.updateMany).not.toHaveBeenCalled();
    expect(deleted().every((key) => key!.startsWith("users/new/"))).toBe(true);
  });

  it("moves anyway when a file is already gone, leaving that link alone", async () => {
    s3Mock.on(CopyObjectCommand, { Key: "users/new/capa.jpg" }).rejects(Object.assign(new Error("gone"), { name: "NoSuchKey" }));
    expect((await moveInvitation("i1", "new")).ok).toBe(true);
    expect(moveData()).not.toHaveProperty("splashImage");
  });

  it("keeps the old files and drops the copies when saving fails", async () => {
    prismaMock.$transaction.mockRejectedValue(new Error("db"));
    await expect(moveInvitation("i1", "new")).rejects.toThrow("db");
    expect(deleted().every((key) => key!.startsWith("users/new/"))).toBe(true);
  });

  it("refuses the same account, an unknown one and one without an address", async () => {
    expect(await moveInvitation("i1", "old")).toMatchObject({ status: 400 });
    customer = { id: "new", handle: null };
    expect(await moveInvitation("i1", "new")).toMatchObject({ status: 400 });
    customer = null;
    expect(await moveInvitation("i1", "new")).toMatchObject({ status: 404 });
    expect(s3Mock.calls()).toHaveLength(0);
  });

  it("takes a plan that was paid for along, with its extra people", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({ ...invitation, planId: "p1", extraGuests: 25, user: { handle: "simango" }, plan: { price: 1000 } } as never);
    expect((await moveInvitation("i1", "new")).ok).toBe(true);
    expect(moveData()).not.toHaveProperty("planId");
    expect(moveData()).not.toHaveProperty("extraGuests");
    expect(prismaMock.invitation.updateMany).toHaveBeenCalledWith({ where: { extraDateOfId: "i1" }, data: { extraDateOfId: null } });
  });

  it("leaves a free one behind, taking the new account's own when it covers the invitation", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue({ ...invitation, planId: "fundador", user: { handle: "simango" }, plan: { price: 0 } } as never);
    plan = { id: "p2", eventType: null, invitationLimit: 1, guestLimit: 50 };
    await moveInvitation("i1", "new");
    expect(moveData()).toMatchObject({ planId: "p2", planGrantedAt: expect.any(Date) });
    prismaMock.invitation.updateMany.mockClear();
    prismaMock.guest.aggregate.mockResolvedValue({ _sum: { count: 51 } } as never);
    await moveInvitation("i1", "new");
    expect(moveData()).toMatchObject({ planId: null, planGrantedAt: null });
  });
});

describe("POST /api/admin/invitations/[id]/move", () => {
  const call = (body: object, secret = "s3cret") =>
    POST(new Request("http://localhost/api", { method: "POST", headers: { authorization: `Bearer ${secret}` }, body: JSON.stringify(body) }), { params: Promise.resolve({ id: "i1" }) });

  it("is ours only, and needs a customer", async () => {
    expect((await call({ customerId: "new" }, "wrong")).status).toBe(401);
    expect((await call({ customerId: { not: "" } })).status).toBe(400);
    expect((await call({ customerId: "new" })).status).toBe(200);
  });
});
