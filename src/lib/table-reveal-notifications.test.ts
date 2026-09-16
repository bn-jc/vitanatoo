import { describe, it, expect } from "vitest";
import { buildTableRevealMessage } from "./table-reveal-notifications";

const base = {
  guestName: "Ana",
  brideName: "Maria",
  groomName: "João",
  tableName: "Mesa 5",
  link: "https://vitana.rsvp/sabado/ana-silva",
};

describe("buildTableRevealMessage", () => {
  it("greets the guest by name and mentions the couple", () => {
    const msg = buildTableRevealMessage(base);
    expect(msg).toContain("Ana");
    expect(msg).toContain("João & Maria");
  });

  it("includes the table name and the link", () => {
    const msg = buildTableRevealMessage(base);
    expect(msg).toContain("Mesa 5");
    expect(msg).toContain(base.link);
  });
});
