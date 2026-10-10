import { describe, it, expect, beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));
const getSession = vi.fn();
vi.mock("@/lib/session", () => ({ getSession: () => getSession() }));
const notFound = vi.fn(() => { throw new Error("NEXT_NOT_FOUND"); });
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "user-agent": "Mozilla/5.0 (iPhone)" }) }));

import { makeInvitation, makeGuest } from "@/test/fixtures";
import InvitePage from "./[eventSlug]/[guestSlug]/page";

beforeEach(() => {
  resetPrismaMock();
  getSession.mockResolvedValue(null);
  prismaMock.invitation.findUnique.mockResolvedValue(
    makeInvitation({ slug: "sabado", userId: "owner", previewCode: "yeuejhjs", countdownRecipientPhones: "[\"841234567\"]" })
  );
  prismaMock.guest.findUnique.mockResolvedValue(null);
});

async function render(guestSlug: string) {
  return InvitePage({ params: Promise.resolve({ eventSlug: "sabado", guestSlug }) });
}

/** The invitation handed to the client component, as rendered into the page. */
function clientInvitation(page: Awaited<ReturnType<typeof render>>) {
  const children = (page as { props: { children: { props: Record<string, unknown> }[] } }).props.children;
  return children[1].props.children as { props: { initialInvitation: Record<string, unknown> } };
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

  it("doesn't hand the code or the countdown phones to a guest", async () => {
    prismaMock.invitation.findUnique.mockResolvedValue(
      makeInvitation({ slug: "sabado", userId: "owner", status: "PUBLISHED", previewCode: "yeuejhjs", countdownRecipientPhones: "[\"841234567\"]" })
    );
    prismaMock.guest.findUnique.mockResolvedValue(makeGuest({ slug: "ana-silva-qwertyui" }));
    const inv = clientInvitation(await render("ana-silva-qwertyui")).props.initialInvitation;
    expect(inv.previewCode).toBeNull();
    expect(inv.countdownRecipientPhones).toEqual([]);
  });

  it("still gives the owner the code", async () => {
    getSession.mockResolvedValue({ user: { id: "owner" } });
    const inv = clientInvitation(await render("preview-yeuejhjs")).props.initialInvitation;
    expect(inv.previewCode).toBe("yeuejhjs");
  });
});
