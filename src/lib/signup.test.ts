import { describe, it, expect, vi } from "vitest";
import { prismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { freeHandleSuggestions, handleCandidates, readSignup } from "./signup";

describe("readSignup", () => {
  it("normalises the details", () => {
    const { input, problems } = readSignup({ name: "  Luísa   Chambule ", phone: "84 123 4567", email: " Luisa@Gmail.com ", handle: "Luisa" });
    expect(input).toEqual({ name: "Luísa Chambule", phone: "841234567", email: "luisa@gmail.com", handle: "luisa" });
    expect(problems).toEqual({});
  });

  it("says what's wrong with each field", () => {
    const { problems } = readSignup({ name: "", phone: "123", email: "luisa@", handle: "dashboard" });
    expect(Object.keys(problems).sort()).toEqual(["email", "handle", "name", "phone"]);
  });
});

describe("handleCandidates", () => {
  it("offers link names from the person's name, all valid", () => {
    expect(handleCandidates("Luísa Maria Chambule", 2026)).toEqual([
      "luisa-maria-chambule", "luisa-chambule", "luisa", "luisa-maria-chambule-2027", "luisa-2027", "luisa-maria-chambule-convites",
    ]);
    expect(handleCandidates("Demo", 2026)).not.toContain("demo");
  });
});

describe("freeHandleSuggestions", () => {
  const taken = (isTaken: (handle: string) => boolean) =>
    prismaMock.user.findMany.mockImplementation((async ({ where }: { where: { handle: { in: string[] } } }) =>
      where.handle.in.filter(isTaken).map((handle) => ({ handle }))) as never);

  it("numbers a name whose usual links are all taken, however many share it", async () => {
    taken((h) => !/-\d{1,2}$/.test(h));
    expect(await freeHandleSuggestions("Ana")).toEqual(["ana-2", "ana-3", "ana-4"]);
    taken((h) => !(Number(h.split("-").pop()) >= 120 && Number(h.split("-").pop()) < 1000));
    expect(await freeHandleSuggestions("Ana")).toEqual(["ana-120", "ana-121", "ana-122"]);
  });

  it("always offers a valid one", async () => {
    taken(() => false);
    expect((await freeHandleSuggestions("李"))[0]).toBe("convite-2");
    expect((await freeHandleSuggestions("Demóstenes"))[0]).toBe("convite-demostenes-2");
    taken((h) => !/-\d{1,2}$/.test(h));
    for (const h of await freeHandleSuggestions("Maria Antónia da Conceição Nhantumbo Macamo")) expect(h.length).toBeLessThanOrEqual(40);
  });
});
