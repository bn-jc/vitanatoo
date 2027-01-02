import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
const getSession = vi.fn();
vi.mock("@/lib/session", () => ({ getSession: () => getSession() }));
const notFound = vi.fn(() => { throw new Error("NEXT_NOT_FOUND"); });
const redirect = vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); });
vi.mock("next/navigation", () => ({ notFound: () => notFound(), redirect: (to: string) => redirect(to) }));

import { makeInvitation, makeGuest } from "@/test/fixtures";
import { InvitePage } from "./[eventSlug]/invite-page";

beforeEach(() => {
  resetPrismaMock();
  getSession.mockResolvedValue(null);
  prismaMock.invitation.findUnique.mockResolvedValue(
    makeInvitation({ slug: "sabado", userId: "owner", previewCode: "yeuejhjs" })
  );
  prismaMock.guest.findUnique.mockResolvedValue(null);
});

async function render(guestSlug: string, customer: string | null = null) {
  return InvitePage({ inviteRef: { customer, eventSlug: "sabado", guestSlug } });
}

/** The invitation handed to the client component, as rendered into the page. */
function clientInvitation(page: Awaited<ReturnType<typeof render>>) {
  const children = (page as { props: { children: { props: Record<string, unknown> }[] } }).props.children;
  // Inside the <Suspense>, whatever else the page draws beside it.
  type Client = { props?: { initialInvitation?: unknown } } | undefined;
  return children.map((child) => child.props.children).find((inner) => (inner as Client)?.props?.initialInvitation) as { props: { initialInvitation: Record<string, unknown> } };
}

describe("invite preview link", () => {
  it("opens with the invitation's own code", async () => {
    const page = await render("preview-yeuejhjs");
    expect(clientInvitation(page).props.initialInvitation.slug).toBe("sabado");
  });

  it("no longer opens at the bare /preview", async () => {
    await expect(render("preview")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("doesn't open with a wrong code", async () => {
    await expect(render("preview-aaaaaaaa")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("doesn't open for an invitation without a code yet", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(makeInvitation({ slug: "sabado", previewCode: null }));
    await expect(render("preview-")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("doesn't hand the code to a guest", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(
      makeInvitation({ slug: "sabado", userId: "owner", status: "PUBLISHED", previewCode: "yeuejhjs" })
    );
    prismaMock.guest.findUnique.mockResolvedValue(makeGuest({ slug: "ana-silva-qwertyui" }));
    const inv = clientInvitation(await render("ana-silva-qwertyui")).props.initialInvitation;
    expect(inv.previewCode).toBeNull();
  });

  it("still gives the owner the code", async () => {
    getSession.mockResolvedValue({ user: { id: "owner" } });
    const inv = clientInvitation(await render("preview-yeuejhjs")).props.initialInvitation;
    expect(inv.previewCode).toBe("yeuejhjs");
  });
});

describe("guest links on the shared app (/{customer}/{event}/{guest})", () => {
  const withOwner = (handle: string | null) =>
    ({ ...makeInvitation({ slug: "sabado", userId: "owner", status: "PUBLISHED", previewCode: "yeuejhjs", ownerHandle: "ayla" }), user: { handle } });

  beforeEach(() => {
    vi.stubEnv("INSTANCE_MODE", "platform");
    prismaMock.guest.findUnique.mockResolvedValue(makeGuest({ slug: "ana-silva-qwertyui" }));
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sends a link from before the invitation moved on to its new address", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(withOwner("ayla") as never);
    prismaMock.invitationFormerHandle.findUnique.mockResolvedValue({ invitationId: "i", handle: "rui" } as never);
    await expect(render("ana-silva-qwertyui", "rui")).rejects.toThrow("REDIRECT /ayla/sabado/ana-silva-qwertyui");
    await expect(render("preview-yeuejhjs", "rui")).rejects.toThrow("REDIRECT /ayla/sabado/preview-yeuejhjs");
  });

  it("gives nothing away under an old address for a guest that doesn't exist", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(withOwner("ayla") as never);
    prismaMock.invitationFormerHandle.findUnique.mockResolvedValue({ invitationId: "i", handle: "rui" } as never);
    prismaMock.guest.findUnique.mockResolvedValue(null);
    await expect(render("ninguem", "rui")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("opens under the owner's own handle", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(withOwner("ayla") as never);
    const inv = clientInvitation(await render("ana-silva-qwertyui", "ayla")).props.initialInvitation;
    expect(inv.slug).toBe("sabado");
  });

  it("doesn't open under another customer's handle, whatever the invitation's copy says", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(withOwner("rui") as never);
    await expect(render("ana-silva-qwertyui", "ayla")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("doesn't open without the customer", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(withOwner("ayla") as never);
    await expect(render("ana-silva-qwertyui")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("isn't served by a couple's own instance", async () => {
    vi.stubEnv("INSTANCE_MODE", "couple");
    prismaMock.invitation.findUnique.mockResolvedValue(withOwner("ayla") as never);
    await expect(render("ana-silva-qwertyui", "ayla")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
