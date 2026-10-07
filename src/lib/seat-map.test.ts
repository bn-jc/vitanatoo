import { describe, it, expect } from "vitest";
import { layoutSeats, seatsCaption, MAX_SEATS } from "./seat-map";

const kinds = (seats: { kind: string }[]) => seats.map((s) => s.kind);
const count = (seats: { kind: string }[], kind: string) => seats.filter((s) => s.kind === kind).length;

describe("layoutSeats", () => {
  it("draws one chair per seat at the table: the guest's, the others', then free ones", () => {
    const seats = layoutSeats(8, 6, 3);
    expect(seats).toHaveLength(8);
    expect(kinds(seats)).toEqual(["mine", "mine", "mine", "taken", "taken", "taken", "free", "free"]);
  });

  it("follows the table's own capacity", () => {
    expect(layoutSeats(6, 2, 2)).toHaveLength(6);
    expect(layoutSeats(12, 2, 2)).toHaveLength(12);
  });

  it("gives an over-full table a chair per person instead of leaving someone out", () => {
    const seats = layoutSeats(8, 11, 3);
    expect(seats).toHaveLength(11);
    expect(count(seats, "mine")).toBe(3);
    expect(count(seats, "taken")).toBe(8);
    expect(count(seats, "free")).toBe(0);
  });

  it("caps how many chairs it draws", () => {
    expect(layoutSeats(60, 50, 2)).toHaveLength(MAX_SEATS);
  });

  it("centres the guest's chairs at the top of the table", () => {
    const [only] = layoutSeats(8, 1, 1);
    expect(only.x).toBeCloseTo(0.5);
    expect(only.y).toBeCloseTo(0.1);
    const mine = layoutSeats(8, 3, 3).filter((s) => s.kind === "mine");
    expect((mine[0].x + mine[2].x) / 2).toBeCloseTo(0.5);
  });

  it("stays inside the drawing", () => {
    for (const s of layoutSeats(10, 4, 2)) {
      expect(s.x).toBeGreaterThanOrEqual(0.1 - 1e-9);
      expect(s.x).toBeLessThanOrEqual(0.9 + 1e-9);
    }
  });
});

describe("seatsCaption", () => {
  it("speaks to one guest or a party", () => {
    expect(seatsCaption(1)).toBe("1 lugar guardado para si");
    expect(seatsCaption(3)).toBe("3 lugares guardados para vós");
  });
});
