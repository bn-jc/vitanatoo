import { describe, it, expect, vi } from "vitest";
import { prismaMock } from "@/test/prismaMock";

vi.mock("@/lib/db", () => ({ prisma: prismaMock }));

import { handleCandidates, readSignup } from "./signup";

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
