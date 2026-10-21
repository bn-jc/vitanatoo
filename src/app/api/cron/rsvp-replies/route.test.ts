import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/rsvp-reply-queue", () => ({ drainRsvpReplyQueue: vi.fn() }));
vi.mock("@/lib/guest-message-queue", () => ({ drainGuestMessageQueue: vi.fn() }));
const afterTasks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => { afterTasks.push(task); },
}));

import { makeRequest } from "@/test/apiTestUtils";
import { drainRsvpReplyQueue } from "@/lib/rsvp-reply-queue";
import { drainGuestMessageQueue } from "@/lib/guest-message-queue";
import { POST } from "./route";

function callRoute(headers: Record<string, string> = { authorization: "Bearer test-secret" }) {
  return POST(makeRequest("http://localhost/api/cron/rsvp-replies", { method: "POST", headers }));
}

beforeEach(() => {
  resetPrismaMock();
  afterTasks.length = 0;
  vi.mocked(drainRsvpReplyQueue).mockReset();
  vi.mocked(drainGuestMessageQueue).mockReset();
  prismaMock.queuedGuestMessage.count.mockResolvedValue(0);
  process.env.CRON_SECRET = "test-secret";
});

afterEach(() => {
  delete process.env.CRON_SECRET;
});

describe("POST /api/cron/rsvp-replies", () => {
  it("rejects a request without the cron secret", async () => {
    const res = await callRoute({});
    expect(res.status).toBe(401);
  });

  it("starts sending the waiting replies after answering", async () => {
    prismaMock.queuedRsvpReply.count.mockResolvedValue(3);
    const res = await callRoute();
    expect(await res.json()).toEqual({ waiting: 3, guestMessages: 0 });
    await afterTasks[0]();
    expect(drainRsvpReplyQueue).toHaveBeenCalledTimes(1);
    expect(drainGuestMessageQueue).not.toHaveBeenCalled();
  });

  it("also picks up the automatic guest messages still waiting", async () => {
    prismaMock.queuedRsvpReply.count.mockResolvedValue(0);
    prismaMock.queuedGuestMessage.count.mockResolvedValue(5);
    const res = await callRoute();
    expect(await res.json()).toEqual({ waiting: 0, guestMessages: 5 });
    expect(afterTasks).toHaveLength(1);
    await afterTasks[0]();
    expect(drainGuestMessageQueue).toHaveBeenCalledTimes(1);
    expect(drainRsvpReplyQueue).not.toHaveBeenCalled();
  });

  it("does nothing when nothing is waiting", async () => {
    prismaMock.queuedRsvpReply.count.mockResolvedValue(0);
    const res = await callRoute();
    expect(await res.json()).toEqual({ waiting: 0, guestMessages: 0 });
    expect(afterTasks).toHaveLength(0);
  });
});
