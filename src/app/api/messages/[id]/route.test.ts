import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { withSession, makeRequest, makeParams } from "@/test/apiTestUtils";
import { makeInvitation } from "@/test/fixtures";
import { PATCH, PUT, DELETE } from "./route";

const sessionUser = { id: "owner1", phone: "841234567", name: "Ana", role: "USER" };

function messageWithInvitation(overrides = {}, invitationOverrides = {}) {
  return { id: "m1", approved: false, invitation: makeInvitation({ userId: sessionUser.id, ...invitationOverrides }), ...overrides } as never;
}

beforeEach(() => resetPrismaMock());

describe("PATCH /api/messages/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { approved: true } }), makeParams({ id: "m1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { approved: true } }), makeParams({ id: "m1" })));
    expect(res.status).toBe(401);
  });

  it("returns 400 when approved is missing", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: {} }), makeParams({ id: "m1" })));
    expect(res.status).toBe(400);
  });

  it("returns 400 when approved isn't a boolean", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation());
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { approved: "yes" } }), makeParams({ id: "m1" })));
    expect(res.status).toBe(400);
  });

  it("updates the approved flag", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation());
    prismaMock.message.update.mockResolvedValue({ id: "m1", approved: true } as never);
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { approved: true } }), makeParams({ id: "m1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.message.update).toHaveBeenCalledWith({ where: { id: "m1" }, data: { approved: true } });
  });

  it("returns 500 on a database error", async () => {
    prismaMock.message.findUnique.mockRejectedValue(new Error("db down"));
    const res = await withSession({ user: sessionUser }, () => PATCH(makeRequest("http://localhost/x", { method: "PATCH", body: { approved: true } }), makeParams({ id: "m1" })));
    expect(res.status).toBe(500);
  });
});

describe("PUT /api/messages/[id] (aliases PATCH)", () => {
  it("delegates to the same PATCH behavior", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation());
    prismaMock.message.update.mockResolvedValue({ id: "m1", approved: true } as never);
    const res = await withSession({ user: sessionUser }, () => PUT(makeRequest("http://localhost/x", { method: "PUT", body: { approved: true } }), makeParams({ id: "m1" })));
    expect(res.status).toBe(200);
  });
});

describe("DELETE /api/messages/[id]", () => {
  it("returns 401 with no session", async () => {
    const res = await withSession(null, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "m1" })));
    expect(res.status).toBe(401);
  });

  it("returns 401 when the session user doesn't own the invitation", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation({}, { userId: "someone-else" }));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "m1" })));
    expect(res.status).toBe(401);
  });

  it("hard-deletes the message", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation());
    prismaMock.message.delete.mockResolvedValue({} as never);
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "m1" })));
    expect(res.status).toBe(200);
    expect(prismaMock.message.delete).toHaveBeenCalledWith({ where: { id: "m1" } });
  });

  it("returns 500 without the database's own words on an error", async () => {
    prismaMock.message.findUnique.mockResolvedValue(messageWithInvitation());
    prismaMock.message.delete.mockRejectedValue(new Error("constraint violation"));
    const res = await withSession({ user: sessionUser }, () => DELETE(new Request("http://localhost/x"), makeParams({ id: "m1" })));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("Não foi possível apagar a mensagem.");
  });
});
