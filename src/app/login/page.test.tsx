import { beforeEach, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`to ${to}`); } }));
vi.mock("@/lib/session", () => ({ getSession: vi.fn() }));
vi.mock("./LoginPage", () => ({ default: () => null }));

import { getSession } from "@/lib/session";
import Page from "./page";

const open = (next?: string) => Page({ searchParams: Promise.resolve({ next }) });
beforeEach(() => vi.mocked(getSession).mockReset());

it("sends whoever is already logged in straight on, never off the site", async () => {
  vi.mocked(getSession).mockResolvedValue({ userId: "u1" } as never);
  await expect(open()).rejects.toThrow(/^to \/dashboard$/);
  await expect(open("/admin")).rejects.toThrow(/^to \/admin$/);
  await expect(open("//evil.com")).rejects.toThrow(/^to \/dashboard$/);
});

it("shows the form to everyone else", async () => {
  vi.mocked(getSession).mockResolvedValue(null);
  await expect(open("/admin")).resolves.toBeTruthy();
});
