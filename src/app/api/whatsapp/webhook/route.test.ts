import { createHmac } from "node:crypto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/whatsapp-rsvp-buttons", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/whatsapp-rsvp-buttons")>()),
  handleRsvpButtonTap: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/whatsapp-delivery", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/whatsapp-delivery")>()),
  recordDeliveryFailure: vi.fn(),
}));
const afterTasks = vi.hoisted(() => [] as Array<() => unknown>);
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => unknown) => { afterTasks.push(task); },
}));

import { handleRsvpButtonTap } from "@/lib/whatsapp-rsvp-buttons";
import { recordDeliveryFailure } from "@/lib/whatsapp-delivery";
import { GET, POST } from "./route";

const handleMock = vi.mocked(handleRsvpButtonTap);
const failureMock = vi.mocked(recordDeliveryFailure);
const URL_BASE = "https://luyben.vitana.rsvp/api/whatsapp/webhook";

const TAP_BODY = JSON.stringify({
  entry: [{ changes: [{ value: { messages: [
    { from: "258849876543", id: "wamid.a", type: "button", button: { payload: "rsvp:g1:CONFIRMED", text: "Confirmo a minha presença" } },
  ] } }] }],
});

function signed(body: string, secret = "app-secret") {
  return new NextRequest(URL_BASE, {
    method: "POST",
    body,
    headers: { "content-type": "application/json", "x-hub-signature-256": `sha256=${createHmac("sha256", secret).update(body).digest("hex")}` },
  });
}

beforeEach(() => {
  afterTasks.length = 0;
  handleMock.mockReset().mockResolvedValue("recorded");
  failureMock.mockReset().mockResolvedValue(true);
  vi.stubEnv("META_WHATSAPP_VERIFY_TOKEN", "verify-me");
  vi.stubEnv("META_WHATSAPP_APP_SECRET", "app-secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/whatsapp/webhook", () => {
  it("answers Meta's challenge with the right verify token", async () => {
    const res = await GET(new NextRequest(`${URL_BASE}?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345`));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("12345");
  });

  it("refuses a wrong token", async () => {
    const res = await GET(new NextRequest(`${URL_BASE}?hub.mode=subscribe&hub.verify_token=nope&hub.challenge=12345`));
    expect(res.status).toBe(403);
  });

  it("refuses everything when no verify token is set", async () => {
    vi.stubEnv("META_WHATSAPP_VERIFY_TOKEN", "");
    const res = await GET(new NextRequest(`${URL_BASE}?hub.mode=subscribe&hub.verify_token=&hub.challenge=1`));
    expect(res.status).toBe(403);
  });
});

describe("POST /api/whatsapp/webhook", () => {
  it("acknowledges straight away and handles the tap after", async () => {
    const res = await POST(signed(TAP_BODY));
    expect(res.status).toBe(200);
    expect(handleMock).not.toHaveBeenCalled();

    for (const task of afterTasks) await task();
    expect(handleMock).toHaveBeenCalledWith({ from: "258849876543", payload: "rsvp:g1:CONFIRMED", messageId: "wamid.a" });
  });

  it("rejects a body not signed with the app secret", async () => {
    const res = await POST(signed(TAP_BODY, "someone-else"));
    expect(res.status).toBe(401);
    expect(afterTasks).toHaveLength(0);
  });

  it("is off without an app secret", async () => {
    vi.stubEnv("META_WHATSAPP_APP_SECRET", "");
    expect((await POST(signed(TAP_BODY))).status).toBe(503);
  });

  it("acknowledges delivery receipts without doing anything", async () => {
    const res = await POST(signed(JSON.stringify({ entry: [{ changes: [{ value: { statuses: [{ id: "wamid.x", status: "read" }] } }] }] })));
    expect(res.status).toBe(200);
    expect(afterTasks).toHaveLength(0);
  });

  it("records a message Meta couldn't deliver", async () => {
    const res = await POST(signed(JSON.stringify({ entry: [{ changes: [{ value: { statuses: [
      { id: "wamid.bad", status: "failed", errors: [{ code: 131026, title: "Message undeliverable" }] },
    ] } }] }] })));
    expect(res.status).toBe(200);
    for (const task of afterTasks) await task();
    expect(failureMock).toHaveBeenCalledWith({ messageId: "wamid.bad", reason: "131026 Message undeliverable" });
  });
});
