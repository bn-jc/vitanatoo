/// <reference types="vite/client" />
/**
 * Cross-account safety on the shared app: customer B, logged in, calls
 * every authenticated API route with customer A's ids, and must be refused
 * (or answered with nothing of A's), and nothing written. The database mock behaves
 * like the real one for this: A's records come back for any query, except
 * one scoped to B, which matches nothing.
 *
 * Every route file is found automatically, so a new route can't be
 * forgotten: it's checked here, or listed in NOT_OWNER_SCOPED with why.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";
import { withSession } from "@/test/apiTestUtils";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
vi.mock("@/lib/whatsapp", () => ({ sendWhatsAppTemplate: vi.fn(), sendWhatsAppText: vi.fn(), isWhatsAppConfigured: vi.fn(() => true) }));
vi.mock("@/lib/storage", async (orig) => ({ ...(await orig<object>()), uploadToStorage: vi.fn(), deleteFromStorage: vi.fn() }));

/** Routes with no customer's ids to protect, and why. */
const NOT_OWNER_SCOPED: Record<string, string> = {
  "admin/customers": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/customers/[id]/act-as": "ours: admin accounts only (tested in its own route test)",
  "admin/customers/[id]/plan": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/customers/[id]/handle": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/customers/[id]/phones": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/invitations/[id]/plan": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/invitations/[id]/move": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/integrations": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/payment-accounts": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/plan-offer": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/plans": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/plans/[id]": "ours: admin accounts (ADMIN_PHONES) or ADMIN_SECRET as a bearer",
  "admin/return": "only an admin acting as a customer, back to their own account",
  "auth/login": "public: logs in",
  "auth/logout": "only clears this browser's cookie",
  "auth/me": "the logged-in user's own account",
  "auth/profile": "the logged-in user's own account",
  "auth/password": "the logged-in user's own account",
  "auth/reset-password/send": "public: sends a code to the account's own email",
  "auth/reset-password/verify": "public: needs the code",
  "auth/code/send": "public: sends a login code only to the account's own phone",
  "auth/code/verify": "public: needs the code from the phone",
  "auth/signup/check": "public: says whether a link name or phone is free",
  "auth/signup/start": "public: sends a code to the phone being signed up",
  "auth/signup/verify": "public: creates a new account, needs the code from the phone",
  "cron/rsvp-reminder": "behind CRON_SECRET",
  "cron/rsvp-replies": "behind CRON_SECRET",
  "cron/table-reveal": "behind CRON_SECRET",
  "cron/thank-you": "behind CRON_SECRET",
  "cron/retention": "behind CRON_SECRET",
  "health": "public status, no data",
  "health/whatsapp": "behind CRON_SECRET",
  "whatsapp/webhook": "signed by Meta; answers only from the guest's own number",
  "guests/[id]/opened": "public: a guest's own visit counter",
  "integrations/status": "whether WhatsApp is up, no customer data",
  "upload": "writes under the logged-in user's own folder",
};
/** Public methods of routes that are otherwise owner-only: what a guest may do. */
const PUBLIC_METHODS: Record<string, string[]> = {
  "messages": ["GET", "POST"],         // the mural a guest reads and writes on
  "tables": ["GET"],                    // a guest's table and how full it is
  "guests/[id]": ["GET", "PUT"],        // a guest's own RSVP, by their link
  "invitations/[id]": ["GET"],          // a published invitation as its guests see it (owner-only fields stripped)
};

const A = "userA";
const B = { user: { id: "userB", phone: "849999999", name: "B" } };

const invitationA = {
  id: "invA", userId: A, ownerHandle: "a", slug: "evento-a", previewCode: "abcdefgh", title: "A", type: "wedding",
  status: "PUBLISHED", brideName: "Ana", groomName: "Rui", eventDate: new Date("2027-01-01"), programItems: "[]",
  galleryImages: "[]", registryItems: "[]", registryAccounts: "[]", lyrics: "[]", showRegistry: true, registryStore: "Loja",
  user: { id: A, handle: "a" },
};
const recordA = {
  id: "recA", userId: A, invitationId: "invA", name: "Ana Silva", slug: "ana-xxxxxxxx", phone: "841234567",
  status: "CONFIRMED", count: 2, tableId: "recA", groupId: "recA", capacity: 10, approved: false,
  invitation: invitationA, user: invitationA.user, sentMessages: [], guests: [], tables: [], guestGroups: [],
};

/** Whether a query names user B anywhere: then A's records don't match. */
function scopedToB(args: unknown): boolean {
  return JSON.stringify(args ?? {}).includes(B.user.id);
}
const WRITES = ["create", "createMany", "update", "updateMany", "delete", "deleteMany", "upsert"] as const;
const MODELS = ["invitation", "guest", "table", "guestGroup", "message", "sentMessage", "queuedRsvpReply", "user"] as const;

let calls = 0;
/** Fails a route that loops on the database (e.g. a slug "taken" forever) instead of running out of memory. */
function counted<T>(fn: (args: unknown) => T): (args: unknown) => T {
  return (args) => {
    if (++calls > 500) throw new Error("looped on the database");
    return fn(args);
  };
}

function databaseOfA() {
  calls = 0;
  for (const name of MODELS) {
    const model = prismaMock[name] as unknown as Record<string, { mockImplementation: (fn: (args: unknown) => unknown) => void }>;
    const one = name === "invitation" ? invitationA : name === "user" ? invitationA.user : recordA;
    model.findUnique.mockImplementation(counted(async (args) => (scopedToB(args) ? null : one)));
    model.findUniqueOrThrow?.mockImplementation(counted(async (args) => { if (scopedToB(args)) throw new Error("not found"); return one; }));
    model.findFirst.mockImplementation(counted(async (args) => (scopedToB(args) ? null : one)));
    model.findMany.mockImplementation(counted(async (args) => (scopedToB(args) ? [] : [one])));
    model.count.mockImplementation(counted(async (args) => (scopedToB(args) ? 0 : 1)));
    for (const w of WRITES) model[w]?.mockImplementation(async () => one);
  }
  prismaMock.$transaction.mockImplementation((async (arg: unknown) =>
    typeof arg === "function" ? (arg as (tx: unknown) => unknown)(prismaMock) : Promise.all(arg as unknown[])) as never);
}

function writesMade(): string[] {
  const made: string[] = [];
  for (const name of MODELS) {
    const model = prismaMock[name] as unknown as Record<string, { mock?: { calls: unknown[] } }>;
    for (const w of WRITES) if (model[w]?.mock?.calls.length) made.push(`${name}.${w}`);
  }
  return made;
}

/** A's ids under every name a route reads them by. */
const BODY_OF_A = {
  invitationId: "invA", guestId: "recA", tableId: "recA", groupId: "recA", id: "recA",
  ids: ["recA"], guestIds: ["recA"], messageIds: ["recA"], guests: [{ id: "recA", name: "X" }],
  name: "X", title: "X", status: "CONFIRMED", approved: true, capacity: 8, channel: "MANUAL", message: "x",
};

const routeModules = import.meta.glob("./**/route.ts");
const routes = Object.keys(routeModules)
  .map((file) => ({ file, route: file.replace(/^\.\//, "").replace(/\/route\.ts$/, "") }))
  .filter(({ route }) => !(route in NOT_OWNER_SCOPED));

describe("customer B can't reach customer A's data through any route", () => {
  beforeEach(() => {
    resetPrismaMock();
    databaseOfA();
  });

  it("checks every route that isn't listed as public", () => {
    expect(routes.length).toBeGreaterThan(20);
  });

  for (const { file, route } of routes) {
    it(route, async () => {
      const mod = (await routeModules[file]()) as Record<string, unknown>;
      const methods = ["GET", "POST", "PUT", "PATCH", "DELETE"].filter((m) => typeof mod[m] === "function" && !(PUBLIC_METHODS[route] ?? []).includes(m));
      for (const method of methods) {
        resetPrismaMock();
        databaseOfA();
        const url = `http://localhost/api/${route.replace(/\[\w+\]/g, "recA")}?invitationId=invA`;
        const req = new NextRequest(url, {
          method,
          headers: { "content-type": "application/json" },
          body: method === "GET" || method === "DELETE" ? undefined : JSON.stringify(BODY_OF_A),
        });
        const params = { params: Promise.resolve({ id: "recA", slug: "demo" }) };
        let res: Response;
        try {
          res = await withSession(B, () => (mod[method] as (r: NextRequest, p: unknown) => Promise<Response>)(req, params));
        } catch (error) {
          throw new Error(`${method} /api/${route} threw: ${(error as Error).message}`);
        }
        // Refused, or answered with nothing of A's (e.g. B's own, empty, list).
        if (res.status < 400) {
          const text = await res.text();
          expect(text, `${method} /api/${route} answered ${res.status} with A's data`).not.toMatch(/recA|invA|Ana Silva|evento-a/);
        }
        expect(writesMade(), `${method} /api/${route} wrote`).toEqual([]);
      }
    });
  }
});

describe("the harness itself", () => {
  it("lets customer A reach their own invitation (so the refusals above mean something)", async () => {
    resetPrismaMock();
    databaseOfA();
    const { GET } = await import("./invitations/[id]/route");
    const req = new NextRequest("http://localhost/api/invitations/invA");
    const res = await withSession({ user: { id: A, phone: "841234567", name: "A" } }, () => GET(req, { params: Promise.resolve({ id: "invA" }) }));
    expect(res.status).toBe(200);
  });
});
