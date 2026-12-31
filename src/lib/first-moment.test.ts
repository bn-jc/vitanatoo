import { describe, expect, it } from "vitest";
import type { Invitation } from "@/lib/invitations";
import { firstMoment, momentMapUrl, placeMapUrl } from "./first-moment";

const item = (over = {}) => ({ id: "p", title: "Cerimónia", time: "10:00", location: "Igreja da Polana", map: "", ...over });
const inv = (over = {}) => ({ showProgram: true, programItems: [item()], location: "Maputo", ...over }) as unknown as Invitation;

describe("firstMoment", () => {
  it("is the first with an hour or a place, and none while the programme is off", () => {
    expect(firstMoment(inv({ programItems: [item({ time: "", location: "" }), item({ title: "Copo de Água" })] }))?.title).toBe("Copo de Água");
    expect(firstMoment(inv({ showProgram: false }))).toBeNull();
    expect(firstMoment(inv({ programItems: undefined }))).toBeNull();
  });
});

describe("placeMapUrl", () => {
  it("opens the first place when the invitation only says the city", () => {
    expect(placeMapUrl(inv())).toContain("Igreja%20da%20Polana");
    expect(placeMapUrl(inv({ programItems: [item({ map: "https://maps.app.goo.gl/x" })] }))).toBe("https://maps.app.goo.gl/x");
  });

  it("keeps a place that is one, never swapping it for another", () => {
    expect(placeMapUrl(inv({ location: "Quinta das Acácias" }))).toContain("Quinta%20das%20Ac%C3%A1cias");
  });

  it("falls back to the city, and to nothing without a place", () => {
    expect(placeMapUrl(inv({ programItems: [] }))).toContain("Maputo");
    expect(placeMapUrl(inv({ location: " " }))).toBeNull();
    expect(momentMapUrl({ location: "", map: "" })).toBeNull();
  });
});
